const express = require('express');
const crypto = require('crypto');

const app = express();
app.use(express.json());

const FEISHU_APP_ID = process.env.FEISHU_APP_ID;
const FEISHU_APP_SECRET = process.env.FEISHU_APP_SECRET;
const CLAUDE_API_KEY = process.env.CLAUDE_API_KEY;
const FEISHU_VERIFICATION_TOKEN = process.env.FEISHU_VERIFICATION_TOKEN || '';

// 获取飞书 tenant_access_token
async function getTenantToken() {
  const res = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_id: FEISHU_APP_ID, app_secret: FEISHU_APP_SECRET })
  });
  const data = await res.json();
  return data.tenant_access_token;
}

// 发送飞书消息
async function sendFeishuMessage(receiveId, receiveIdType, text) {
  const token = await getTenantToken();
  await fetch(`https://open.feishu.cn/open-apis/im/v1/messages?receive_id_type=${receiveIdType}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      receive_id: receiveId,
      msg_type: 'text',
      content: JSON.stringify({ text })
    })
  });
}

// 调用 Claude API
async function askClaude(userMessage) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': CLAUDE_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 1000,
      messages: [{ role: 'user', content: userMessage }]
    })
  });
  const data = await res.json();
  return data.content[0].text;
}

// 已处理的消息 ID（防止重复处理）
const processedMessages = new Set();

// 接收飞书事件
app.post('/webhook', async (req, res) => {
  const body = req.body;

  // URL 验证（首次配置时飞书会发送验证请求）
  if (body.type === 'url_verification') {
    return res.json({ challenge: body.challenge });
  }

  res.json({ code: 0 });

  try {
    const event = body.event;
    if (!event || !event.message) return;

    const msgId = event.message.message_id;
    if (processedMessages.has(msgId)) return;
    processedMessages.add(msgId);

    // 只处理文本消息
    if (event.message.message_type !== 'text') return;

    const content = JSON.parse(event.message.content);
    const userText = content.text.replace(/@\S+/g, '').trim();

    if (!userText) return;

    // 判断回复对象
    const chatType = event.message.chat_type;
    const receiveIdType = chatType === 'p2p' ? 'open_id' : 'chat_id';
    const receiveId = chatType === 'p2p' ? event.sender.sender_id.open_id : event.message.chat_id;

    // 调用 Claude
    const reply = await askClaude(userText);
    await sendFeishuMessage(receiveId, receiveIdType, reply);
  } catch (err) {
    console.error('Error:', err);
  }
});

app.get('/', (req, res) => res.send('Claude Bot is running!'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
