# 会议与任务整理工具

**v1.1.0** 支持项目例会、采购催货和复盘会，可核对截止日、修改状态、复制群接龙。

简体中文 · [English](README.en.md)

提取会议行动项，编辑负责人和截止日期后导出。

浏览器本机运行，无需注册，也无需配置付费接口。演示资料均为虚构示例。

[在线使用](https://tianchaodaxing-beep.github.io/pandao-meeting/) · [下载版本](https://github.com/tianchaodaxing-beep/pandao-meeting/releases/latest) · [全部工具](https://github.com/tianchaodaxing-beep/pandao-open-tools)

![界面预览](docs/preview.png)

## 开始使用

从版本页面下载工具压缩包，解压后双击 `index.html`。Windows 也可以双击 `启动工具.cmd`。需要保留整个目录，不能只复制HTML文件。

1. 选择会议日期，粘贴会议文字或读取TXT、Markdown文件。
2. 点击“整理行动项”，逐项核对任务内容、负责人和日期。
3. 补充缺失信息，可手动添加或移除任务，导出表格或文字清单。

## 文件与数据

表格支持 `.xlsx`、`.xls`、`.csv`、`.tsv`；只读取第一个工作表。单表最多20,000行、10 MB。文字文件的支持范围以工具说明为准。

输入资料在浏览器本机处理，不会通过本工具上传到服务器。导出文件由使用者保管。当前版本不自动保存输入，关闭前请导出需要的结果。

## 使用范围

采用本机文字规则提取，不调用语言模型，不保证理解所有自然语言。相对日期基于所选会议日期，未明确的信息留空；识别结果应由使用者核对。

## 开发与许可

使用 Node.js 20 或更新版本运行 `npm test`。运行网页无需安装Node.js或其他依赖。

1.0.5 修复了跨年日期识别问题。从这个版本起，个人与非商用免费，商用须联系 [tianchaodaxing@gmail.com](mailto:tianchaodaxing@gmail.com) 单独取得书面授权。详见 [许可全文](LICENSE)。

1.0.4 及以前的版本仍按发布时的 MIT 协议使用。第三方表格库的许可见 [第三方声明](THIRD_PARTY_NOTICES.md)。

## 反馈与定制需求

请通过[项目问题区](https://github.com/tianchaodaxing-beep/pandao-meeting/issues)描述使用场景、遇到的问题或希望增加的功能。公开反馈请使用演示资料，避免提交客户资料和账号凭据。

## 界面语言

保留中文使用方式，英文说明见 README.en.md。有网页的工具可点击页面上的 English 切换语言，点击“中文”返回。语言切换不会改写已有输入。

## Contact

Project enquiries and collaboration: [tianchaodaxing@gmail.com](mailto:tianchaodaxing@gmail.com)

