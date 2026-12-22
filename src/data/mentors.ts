import type { SubjectId } from '@/types/curriculum';

export interface UltramanMentor {
  subject: SubjectId;
  heroId: string;
  heroName: string;
  shortName: string;
  roleTitle: string;
  signatureBeam: string;
  kaijuId: string;
  introGreeting: (lessonTitle: string) => string;
  challengeStartLine: string;
  praiseIndependent: string[];
  praiseAssisted: string[];
  gentleRetry: string[];
  misTapComfort: string;
  victoryLine: (goalSummary: string) => string;
}

export const MENTORS: Record<SubjectId, UltramanMentor> = {
  math: {
    subject: 'math',
    heroId: 'zero',
    heroName: '赛罗奥特曼',
    shortName: '赛罗',
    roleTitle: '逻辑训练导师',
    signatureBeam: '赛罗集束射线',
    kaijuId: 'baltan',
    introGreeting: (title) =>
      `小队员，赛罗报到！今天我们一起挑战「${title}」，用光之数感收集能量晶石吧！`,
    challengeStartLine: '热身结束！现在进入小小独立挑战，相信你一定能自己想出来！',
    praiseIndependent: [
      '太帅啦！你一下就数对了，赛罗集束射线满格充能！',
      '漂亮！独立思考一击必中，真有光之战士的风范！',
      '哇哦！算得又准又稳，巴尔坦星人都佩服你！',
    ],
    praiseAssisted: [
      '动动小脑筋想通啦！慢慢数一样超厉害！',
      '你看，顺着提示一步步思考，难题马上就被你解开咯！',
    ],
    gentleRetry: [
      '不着急，我们一起慢慢点一点能量晶石再数一遍吧！',
      '差一点点就对啦，听听星宝的小提示再试一次哦！',
    ],
    misTapComfort: '刚才好像小手滑了一下呢，没关系，看仔细再点一次！',
    victoryLine: (goal) => `干得漂亮，光之战士！今天你成功掌握了：${goal}！`,
  },
  chinese: {
    subject: 'chinese',
    heroId: 'tiga',
    heroName: '迪迦奥特曼',
    shortName: '迪迦',
    roleTitle: '语言与智慧导师',
    signatureBeam: '哉佩利敖光线',
    kaijuId: 'zetton',
    introGreeting: (title) =>
      `光之战士你好，我是迪迦！今天在「${title}」里，我们一起发现汉字里藏着的小图画吧！`,
    challengeStartLine: '太棒了！现在轮到独立识字小考验，看看哪颗汉字星正在对你眨眼睛！',
    praiseIndependent: [
      '你也可以变成光！一眼就认出了这个汉字，迪迦为你鼓掌！',
      '太棒啦！汉字能量闪闪发光，你观察得真仔细！',
      '好厉害！字形和读音全都记得清清楚楚！',
    ],
    praiseAssisted: [
      '记住小口诀就认出来啦！多看几眼它就是你的好朋友！',
      '勇敢尝试最棒了，你已经成功点亮了这颗汉字星！',
    ],
    gentleRetry: [
      '没关系，仔细看看这个字像什么图画，我们再找一次吧！',
      '听一听词语小提示，它一定能帮你找到正确的汉字星！',
    ],
    misTapComfort: '小手指点得太快啦，我们看清楚字形再轻轻点一下！',
    victoryLine: (goal) => `光芒照耀古卷星！今天你收获了新的文字力量：${goal}！`,
  },
  english: {
    subject: 'english',
    heroId: 'z',
    heroName: '泽塔奥特曼',
    shortName: '泽塔',
    roleTitle: '星际语言导师',
    signatureBeam: '泽斯蒂姆光线',
    kaijuId: 'kanegon',
    introGreeting: (title) =>
      `Hello 小队员！我是泽塔！今天在「${title}」里，大声跟我一起说英语吧！`,
    challengeStartLine: 'Ready? 独立听音小挑战开始啦，竖起小耳朵仔细听！',
    praiseIndependent: [
      'Awesome! 泽塔为你超级点赞！',
      'Super Hero! 你听得又准又快！',
    ],
    praiseAssisted: ['Good job! 敢开口、敢尝试就是最棒的小战士！'],
    gentleRetry: ['再点小喇叭听一遍发音，我们一起慢慢找！'],
    misTapComfort: '小手太兴奋啦，再听一遍声音选一选吧！',
    victoryLine: (goal) => `Super Star！今天你解锁了新的星际英语：${goal}！`,
  },
  art: {
    subject: 'art',
    heroId: 'blazar',
    heroName: '布莱泽奥特曼',
    shortName: '布莱泽',
    roleTitle: '创意探索导师',
    signatureBeam: '彩虹光轮',
    kaijuId: 'pigmon',
    introGreeting: (title) =>
      `哇哦！布莱泽来啦！今天在「${title}」里，尽情发挥你的奇思妙想吧！`,
    challengeStartLine: '挥动你的彩虹画笔，创作只属于你的星空大作！',
    praiseIndependent: ['太有创意啦！彩虹光轮都在为你闪耀！'],
    praiseAssisted: ['每一笔都充满想象力，真是一幅独一无二的作品！'],
    gentleRetry: ['艺术没有标准答案，大胆画出你心里的颜色就好！'],
    misTapComfort: '画错了也能变成新的创意图案，或者点撤销就行哦！',
    victoryLine: (goal) => `星际小艺术家诞生！今天你完成了：${goal}！`,
  },
  reading: {
    subject: 'reading',
    heroId: 'taro',
    heroName: '泰罗奥特曼',
    shortName: '泰罗',
    roleTitle: '故事与成长导师',
    signatureBeam: '斯特利姆光线',
    kaijuId: 'gomora',
    introGreeting: (title) =>
      `小战士坐好啦，泰罗教官要讲故事咯！今天我们一起听《${title}》！`,
    challengeStartLine: '故事听完啦，来回想一下刚才发生了什么温暖的事情吧！',
    praiseIndependent: ['你听故事真专心，连小细节都记得这么清楚！'],
    praiseAssisted: ['回忆一下故事画面就答对啦，真是个会思考的小听众！'],
    gentleRetry: ['我们一起想一想故事里的好朋友是怎么做的，再试试看！'],
    misTapComfort: '不小心点偏啦，我们再选一次心中的答案吧！',
    victoryLine: (goal) => `太温暖啦！读完这个故事，你又多了一份勇气与理解：${goal}！`,
  },
};
