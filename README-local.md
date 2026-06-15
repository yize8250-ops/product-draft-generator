# 本地启动方式

## 1. 启动本地服务

打开终端，运行：

```bash
cd /Users/jack/Documents/TRAE/product-draft-generator
PORT=3010 node local-dev-server.js
```

看到下面类似提示后，不要关闭终端：

```text
本地页面：http://127.0.0.1:3010/
图片生成接口：http://127.0.0.1:3010/api/generate-image
```

## 2. 打开网页

浏览器打开：

```text
http://127.0.0.1:3010/
```

不要把 `http://127.0.0.1:3010/api/generate-image` 当网页打开。这个地址是给“生成”按钮调用的接口。

## 3. 设置 API Key 和模型/接入点 ID

进入页面的“设置”，填入火山方舟 API Key 和你账号已开通的图片生成模型/接入点 ID，然后保存。

如果页面提示“model or endpoint does not exist or you do not have access to it”，说明模型/接入点 ID 不属于当前账号，或还没有开通权限。请到火山方舟控制台复制已开通的图片生成接入点 ID。

也可以在启动服务前通过环境变量提供 API Key：

```bash
ARK_API_KEY=你的APIKey node local-dev-server.js
```

也可以在启动服务前通过环境变量提供模型/接入点 ID：

```bash
ARK_IMAGE_MODEL=你的模型或接入点ID ARK_API_KEY=你的APIKey node local-dev-server.js
```
