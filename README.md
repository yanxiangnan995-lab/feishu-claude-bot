# 飞书 Claude 机器人

## 环境变量配置（在 Railway Variables 里填写）

| 变量名 | 说明 |
|--------|------|
| FEISHU_APP_ID | 飞书应用的 App ID |
| FEISHU_APP_SECRET | 飞书应用的 App Secret |
| CLAUDE_API_KEY | Anthropic Claude API Key |

## 部署步骤
1. 将此代码上传到 GitHub 仓库
2. 在 Railway 连接该仓库
3. 填写上方三个环境变量
4. 部署完成后拿到域名，填入飞书事件订阅的请求地址：https://你的域名/webhook
