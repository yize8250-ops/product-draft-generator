# 商品图文草稿生成器

这是一个电商商品图文草稿生成网页，支持批量商品信息管理、主图文案草稿生成，以及调用火山方舟 Doubao-Seedream 模型生成电商图片。

## 功能

- 添加商品信息和商品图片
- 批量生成商品标题、卖点文案和主图草稿
- 素材库管理
- AI 图片生成
- 支持火山方舟 Doubao-Seedream 图片生成模型

## 本地运行

请先安装 Node.js，然后在终端运行：

```bash
cd product-draft-generator
node local-dev-server.js
```

启动成功后打开：

```text
http://127.0.0.1:3010/
```

## AI 图片生成配置

进入网页里的“设置”，填写：

```text
API Key：火山方舟 API Key
模型/接入点 ID：doubao-seedream-4-0-250828
```

如果老师或测试者使用自己的火山方舟账号，也可以填写自己账号已开通的图片生成模型 ID。

## 注意

- 不要把 API Key 写进 HTML、JavaScript 或提交到 GitHub。
- `/api/generate-image` 是接口地址，不是网页预览地址。
- 如果提示模型未开通，请先在火山方舟控制台开通对应模型服务。
- 如果 3010 端口被占用，可以用其他端口启动，例如：

```bash
PORT=3020 node local-dev-server.js
```

如果改了端口，也需要同步修改 `index.fixed.html` 里的 `PROXY_URL`。

## 项目文件

```text
index.fixed.html        网页主体
local-dev-server.js     本地网页预览和 AI 图片代理服务
README.md               项目说明
README-local.md         本地运行补充说明
```
