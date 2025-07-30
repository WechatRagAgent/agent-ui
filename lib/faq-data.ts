export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const faqItems: FaqItem[] = [
  {
    id: 'how-to-start',
    question: '如何开始使用？',
    answer: '直接在下方输入框中输入您的问题，例如："总结一下最近1周的讨论"。系统会基于您选择的群组和微信聊天记录为您提供智能回答。',
  },
  {
    id: 'prompt',
    question: '常用提示词',
    answer: '1. 这周都讨论了什么，总结一下 2. 你现在能获取哪些群聊的信息 3. 群里最近一次讨论【某个话题】是什么时候？谁参与了？'
  },
  {
    id: 'select-groups',
    question: '如何选择群组进行对话？',
    answer: '点击输入框左侧的群组图标，从弹出的列表中选择一个或多个您想要查询的群组。只有已同步的群组才会显示在列表中。',
  },
  {
    id: 'mention-members',
    question: '如何@提及特定成员？',
    answer: '在输入框中输入@符号，系统会自动显示可选成员列表。选择成员后，AI会重点关注该成员的相关聊天内容。',
  },
  {
    id: 'data-sync',
    question: '如何进行数据同步？',
    answer: '点击顶部的"数据同步"按钮，选择需要同步的群组，系统会将微信聊天记录向量化处理，为AI问答提供数据基础。',
  },
  {
    id: 'ai-models',
    question: '支持哪些AI模型？',
    answer: '系统支持多种AI模型，包括 Gemini 2.5 Flash/Pro、GPT-4o-mini、Grok 3 Mini Beta 和 DeepSeek R1。您可以在顶部模型选择器中切换。',
  },
  {
    id: 'google-model-fq',
    question: '使用gemini模型报错',
    answer: 'Gemini模型会对上下文内容进行安全过滤，可能会导致后端API报错，遇到的话尝试使用别的模型即可'
  },
  {
    id: 'troubleshooting',
    question: '遇到问题如何排查？',
    answer: '常见问题：1) 确认API配置正确（设置页面）；2) 确认群组已完成数据同步；3) 检查网络连接；4) 刷新页面重试。如问题持续，请检查浏览器控制台错误信息。',
  },
];