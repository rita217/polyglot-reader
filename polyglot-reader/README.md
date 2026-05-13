# PolyglotReader 📚

PolyglotReader 是一款专为语言学习者设计的跨平台（iOS/Android/iPad）阅读 App。支持导入 PDF 和 EPUB 格式的书籍，内置 AI 深度解读、点读发音、生词收录、智能练习题生成以及悬浮草稿/笔记本功能，全方位提升你的外语（英语、日语、韩语、中文）阅读体验。

## ✨ 核心功能

- **📖 跨格式阅读器**：支持 PDF 和 EPUB 本地导入，针对移动端和 iPad 进行了排版与性能优化。
- **🔊 智能点读**：点击任意单词即可发音，并快速显示释义与语境。
- **🤖 AI 深度解读**：长按选中文本，AI 将为你提供精准翻译、语法解析、文化背景及发音指导。
- **📚 智能生词本**：一键收录生词，自动记录原文语境，并支持掌握程度标记与分类管理。
- **📝 悬浮草稿与笔记**：全局悬浮的面板，随时呼出记录灵感、草稿或详细笔记。
- **🎓 自动练习题生成**：基于你的生词本，AI 自动生成选择题、填空题和语境运用题，智能评分并提供解析。
- **🎨 个性化设置**：支持浅色/深色/护眼模式，自定义字体大小与排版，支持日语假名和中文拼音注音。

## 🚀 技术栈

- **框架**：React Native, Expo (Expo Router)
- **状态管理**：Zustand, AsyncStorage
- **阅读引擎**：PDF.js (PDF), epub.js (EPUB) via React Native WebView
- **AI 引擎**：OpenAI API (GPT-4)
- **UI 组件**：Expo Vector Icons, Reanimated, Gesture Handler

## 📦 安装与运行指南

### 前置要求

- [Node.js](https://nodejs.org/) (v18 或更高版本)
- [pnpm](https://pnpm.io/) 或 npm/yarn
- [Expo Go](https://expo.dev/client) App (安装在你的手机或 iPad 上)

### 本地开发

1. **克隆项目**
   \`\`\`bash
   git clone https://github.com/yourusername/polyglot-reader.git
   cd polyglot-reader
   \`\`\`

2. **安装依赖**
   \`\`\`bash
   pnpm install
   \`\`\`

3. **启动开发服务器**
   \`\`\`bash
   pnpm start
   \`\`\`

4. **在设备上运行**
   - **iOS/iPad**：打开 iPhone/iPad 自带的相机，扫描终端中显示的二维码，即可在 Expo Go 中打开应用。
   - **Android**：使用 Expo Go App 扫描终端中的二维码。

### 配置 AI 功能

1. 在应用内点击底部导航栏的 **「设置」**。
2. 找到 **「AI 功能配置」** 区域。
3. 输入你的 **OpenAI API Key** (以 \`sk-\` 开头)。
4. 点击「测试连接」确认有效后，点击「保存」。

## 📱 如何将 App 安装到苹果手机主屏幕

目前有三种方式可以将此 App 安装到你的 iOS 设备：

### 方法一：使用 Expo Go (推荐日常使用)
这是最简单快捷的方法，无需苹果开发者账号。
1. 在 App Store 搜索并安装 **"Expo Go"**。
2. 按照上方「本地开发」步骤启动项目。
3. 扫描二维码，App 会在 Expo Go 内运行，并在 Expo Go 的主页保留历史记录。

### 方法二：使用 EAS Build 打包 (需要开发者账号)
如果你想获得一个独立的 App 图标并安装到主屏幕：
1. 确保你有一个 [Expo 账号](https://expo.dev/)。
2. 全局安装 EAS CLI：\`npm install -g eas-cli\`
3. 登录 Expo：\`eas login\`
4. 运行打包命令：\`eas build --profile development --platform ios\`
5. 按照提示操作，打包完成后，使用手机扫描二维码即可安装独立的 App。

### 方法三：作为 PWA 添加到主屏幕 (Web 模式)
如果你启动了 Web 模式 (\`pnpm web\`)，并在手机 Safari 中打开：
1. 在 Safari 底部工具栏点击「分享」图标（方框向上箭头）。
2. 向下滑动，选择 **「添加到主屏幕」**。
3. 点击右上角「添加」，即可在桌面看到应用图标。

## 📄 许可证

本项目基于 MIT 许可证开源。

---
*由 Manus AI 构建*
