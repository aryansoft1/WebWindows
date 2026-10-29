/* 桌影模板目录：60 个独立剪辑脚本，12 分类，300 个可编辑分镜。
 * 仅包含结构与文案；不携带媒体地址、媒体二进制或宿主权限。
 * 预设保持只读，创建工程时请复制数据并为工程、片段、字幕分配新 ID。 */
(function () {
  "use strict";
  var catalog = [
    {
      "id": "short-hook",
      "name": "三秒开场·一个小发现",
      "category": "短视频创作",
      "description": "用问题开场，以观察、演示和收束组成一条清楚的短视频。",
      "aspectRatio": "9:16",
      "accent": "#a78bfa",
      "tags": [
        "开场",
        "观察",
        "短内容"
      ],
      "scenes": [
        {
          "title": "抛出问题",
          "caption": "你注意过这个小细节吗？",
          "duration": 3,
          "note": "用主体特写快速建立好奇心。",
          "filter": "punch",
          "transitionOut": "flashWhite"
        },
        {
          "title": "给出线索",
          "caption": "先把视线放到这里。",
          "duration": 4,
          "note": "拍局部细节，避免画面中同时出现多个重点。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "展示变化",
          "caption": "换个角度，答案就出现了。",
          "duration": 5,
          "note": "展示前后两个观察位置。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "解释发现",
          "caption": "原来，关键藏在这个动作里。",
          "duration": 5,
          "note": "慢一点重拍最关键的动作。",
          "filter": "none",
          "transitionOut": "fadeBlack"
        },
        {
          "title": "留下一句",
          "caption": "把今天的小发现记下来。",
          "duration": 3,
          "note": "用干净背景和主体定格结束。",
          "filter": "warm",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "short-before-after",
      "name": "前后对比·小改造",
      "category": "短视频创作",
      "description": "以同机位对比展示一个空间或物件的小改造，保留过程依据。",
      "aspectRatio": "9:16",
      "accent": "#fb7185",
      "tags": [
        "前后对比",
        "改造",
        "同机位"
      ],
      "scenes": [
        {
          "title": "原始状态",
          "caption": "先看看开始时的样子。",
          "duration": 4,
          "note": "固定机位记录全貌。",
          "filter": "mono",
          "transitionOut": "none"
        },
        {
          "title": "问题特写",
          "caption": "这一次，只处理眼前这一处。",
          "duration": 4,
          "note": "给出真实问题的细节画面。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "改造过程",
          "caption": "一点点调整，让它更顺手。",
          "duration": 6,
          "note": "用数个短动作组织过程。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "对齐比较",
          "caption": "相同位置，重新看一遍。",
          "duration": 5,
          "note": "回到与开场一致的构图。",
          "filter": "punch",
          "transitionOut": "flashWhite"
        },
        {
          "title": "使用结果",
          "caption": "完成以后，再实际用一次。",
          "duration": 4,
          "note": "拍摄改造后的日常使用。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "short-challenge",
      "name": "一次挑战·完整记录",
      "category": "短视频创作",
      "description": "明确挑战边界，展示尝试、调整和真实结果。",
      "aspectRatio": "9:16",
      "accent": "#fbbf24",
      "tags": [
        "挑战",
        "过程",
        "记录"
      ],
      "scenes": [
        {
          "title": "立下目标",
          "caption": "今天，试着完成这一件事。",
          "duration": 3,
          "note": "用动作或物件交代目标。",
          "filter": "punch",
          "transitionOut": "none"
        },
        {
          "title": "准备工作",
          "caption": "先把需要的东西准备好。",
          "duration": 4,
          "note": "俯拍准备清单对应的物品。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "第一次尝试",
          "caption": "第一次尝试，还不太顺利。",
          "duration": 5,
          "note": "保留有代表性的真实片段。",
          "filter": "cool",
          "transitionOut": "none"
        },
        {
          "title": "改变方法",
          "caption": "调整一下，再来一次。",
          "duration": 6,
          "note": "展示具体调整，避免只剪结果。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "记录结果",
          "caption": "今天的结果，就记录到这里。",
          "duration": 4,
          "note": "拍最终状态，不用夸张胜负包装。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "short-three-tips",
      "name": "三个小技巧·清单节奏",
      "category": "短视频创作",
      "description": "用三条独立建议形成便于浏览和收藏的内容结构。",
      "aspectRatio": "9:16",
      "accent": "#38bdf8",
      "tags": [
        "清单",
        "技巧",
        "三点式"
      ],
      "scenes": [
        {
          "title": "提出场景",
          "caption": "遇到这个场景，可以试试这三步。",
          "duration": 3,
          "note": "先展示观众熟悉的使用场景。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "技巧一",
          "caption": "第一步：先把顺序理清。",
          "duration": 5,
          "note": "用手部动作或界面标注说明顺序。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "技巧二",
          "caption": "第二步：把常用的放近一点。",
          "duration": 5,
          "note": "展示调整前后的操作位置。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "技巧三",
          "caption": "第三步：结束后留一分钟复查。",
          "duration": 5,
          "note": "拍摄检查动作，让建议可执行。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "简洁回顾",
          "caption": "理顺、靠近、复查。",
          "duration": 3,
          "note": "用三件物品或三个画面完成回顾。",
          "filter": "punch",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "short-mini-story",
      "name": "微故事·转折与回应",
      "category": "短视频创作",
      "description": "用一次日常相遇构成起因、阻碍、转折和回应。",
      "aspectRatio": "9:16",
      "accent": "#f472b6",
      "tags": [
        "微故事",
        "叙事",
        "情绪"
      ],
      "scenes": [
        {
          "title": "建立日常",
          "caption": "本来，这只是普通的一天。",
          "duration": 4,
          "note": "用环境全景交代时间和地点。",
          "filter": "retro",
          "transitionOut": "crossfade"
        },
        {
          "title": "意外出现",
          "caption": "直到，一个小插曲出现了。",
          "duration": 4,
          "note": "拍推动故事的动作或物件。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "面对阻碍",
          "caption": "事情没有按原来的计划走。",
          "duration": 5,
          "note": "用中景保留人物反应。",
          "filter": "cool",
          "transitionOut": "fadeBlack"
        },
        {
          "title": "产生转折",
          "caption": "停一停，换一种方式回应。",
          "duration": 5,
          "note": "以新的动作呈现转折。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "收束余韵",
          "caption": "有些改变，就从这一刻开始。",
          "duration": 4,
          "note": "用环境或背影留下余韵。",
          "filter": "retro",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "product-hero",
      "name": "产品展示·开场到使用",
      "category": "电商产品",
      "description": "从整体外观过渡到细节和实际使用，适合单件产品介绍。",
      "aspectRatio": "4:5",
      "accent": "#c084fc",
      "tags": [
        "产品",
        "外观",
        "使用场景"
      ],
      "scenes": [
        {
          "title": "整体亮相",
          "caption": "把日常需要的，放在眼前。",
          "duration": 4,
          "note": "以干净背景展示产品全貌。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "结构细节",
          "caption": "先看外形，再看细节。",
          "duration": 5,
          "note": "拍摄连接处、开合处和表面纹理。",
          "filter": "cool",
          "transitionOut": "none"
        },
        {
          "title": "上手动作",
          "caption": "拿起来，感受实际的使用方式。",
          "duration": 5,
          "note": "用连续手部动作展示握持和操作。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "放入场景",
          "caption": "让它回到真正的日常场景。",
          "duration": 5,
          "note": "展示桌面、背包或其他实际使用位置。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "信息收尾",
          "caption": "尺寸与使用方式，按你的需要选择。",
          "duration": 4,
          "note": "预留真实规格信息区，拍稳定收尾镜头。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "product-unboxing",
      "name": "开箱记录·一层层揭晓",
      "category": "电商产品",
      "description": "从封装状态到配件清点、外观检查和首次上手。",
      "aspectRatio": "1:1",
      "accent": "#fb923c",
      "tags": [
        "开箱",
        "配件",
        "上手"
      ],
      "scenes": [
        {
          "title": "封装状态",
          "caption": "这一次，从完整包装开始。",
          "duration": 4,
          "note": "展示未打开的包装和封口。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "打开包装",
          "caption": "慢慢打开，看看里面有什么。",
          "duration": 5,
          "note": "保持同一机位记录真实开箱。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "配件清点",
          "caption": "把配件逐件摆出来。",
          "duration": 5,
          "note": "俯拍配件，名称以实际内容替换。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "外观检查",
          "caption": "边缘、表面和接口，逐一看看。",
          "duration": 5,
          "note": "用近景记录真实细节。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "首次上手",
          "caption": "接下来，试试它的基本操作。",
          "duration": 5,
          "note": "只演示已经实际完成的操作。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "product-detail",
      "name": "材质细节·近看一件物品",
      "category": "电商产品",
      "description": "以纹理、结构、开合和光影展示产品细节，不依赖夸张卖点。",
      "aspectRatio": "4:5",
      "accent": "#2dd4bf",
      "tags": [
        "微距",
        "材质",
        "细节"
      ],
      "scenes": [
        {
          "title": "轮廓",
          "caption": "先从轮廓认识它。",
          "duration": 4,
          "note": "用侧光拍完整外形。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "表面纹理",
          "caption": "靠近一点，看表面的纹理。",
          "duration": 5,
          "note": "缓慢移动机位，不夸大材质特性。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "连接结构",
          "caption": "连接的地方，也值得仔细看看。",
          "duration": 5,
          "note": "拍接缝、固定点或转折结构。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "动态细节",
          "caption": "一个简单动作，展示它的使用方式。",
          "duration": 5,
          "note": "用开合、旋转或收纳动作呈现结构。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "回到整体",
          "caption": "细节合在一起，就是它的样子。",
          "duration": 4,
          "note": "用整体镜头回应开头。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "product-use-case",
      "name": "使用演示·解决一个场景",
      "category": "电商产品",
      "description": "围绕一个具体场景，展示准备、操作步骤与实际结果。",
      "aspectRatio": "9:16",
      "accent": "#60a5fa",
      "tags": [
        "演示",
        "场景",
        "操作"
      ],
      "scenes": [
        {
          "title": "交代需求",
          "caption": "今天要处理的是这个小场景。",
          "duration": 4,
          "note": "先展示真实需求，避免泛泛的功能列表。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "准备工具",
          "caption": "把需要的东西放在手边。",
          "duration": 4,
          "note": "拍摄产品与配套物件。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "开始操作",
          "caption": "按照这个顺序，先完成第一步。",
          "duration": 6,
          "note": "用完整动作说明基本操作。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "查看结果",
          "caption": "现在，检查一下实际结果。",
          "duration": 5,
          "note": "用同机位展示操作后的状态。",
          "filter": "punch",
          "transitionOut": "none"
        },
        {
          "title": "使用边界",
          "caption": "是否合适，还要看你的使用条件。",
          "duration": 4,
          "note": "预留条件说明，避免效果承诺。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "product-two-choices",
      "name": "两种选择·场景比较",
      "category": "电商产品",
      "description": "按相同维度比较两种方案，帮助观众理解适用场景。",
      "aspectRatio": "16:9",
      "accent": "#fbbf24",
      "tags": [
        "对比",
        "选择",
        "场景"
      ],
      "scenes": [
        {
          "title": "并排介绍",
          "caption": "两种选择，先放到一起看看。",
          "duration": 4,
          "note": "采用相同光线和比例展示两件物品。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "外观与尺寸",
          "caption": "从外形和实际占用空间开始。",
          "duration": 5,
          "note": "使用真实尺寸，保持对比机位一致。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "方案一场景",
          "caption": "第一种，放在这个场景里使用。",
          "duration": 5,
          "note": "拍方案一的实际使用过程。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "方案二场景",
          "caption": "第二种，换到另一个场景试试。",
          "duration": 5,
          "note": "拍方案二的实际使用过程。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "选择依据",
          "caption": "按自己的空间和习惯做选择。",
          "duration": 4,
          "note": "列出已展示的差异，不虚构排名。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "tutorial-app",
      "name": "软件入门·完成第一个任务",
      "category": "操作教程",
      "description": "用明确任务串联界面定位、操作步骤与结果检查。",
      "aspectRatio": "16:9",
      "accent": "#38bdf8",
      "tags": [
        "软件教程",
        "入门",
        "录屏"
      ],
      "scenes": [
        {
          "title": "任务目标",
          "caption": "这一段，我们完成一个小任务。",
          "duration": 4,
          "note": "展示最终结果的简短预览。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "找到入口",
          "caption": "先找到操作入口。",
          "duration": 5,
          "note": "录屏保持光标与界面文字清楚。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "关键操作",
          "caption": "跟着这个顺序，完成主要设置。",
          "duration": 6,
          "note": "分两到三个动作展示核心操作。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "检查结果",
          "caption": "完成后，检查这里的变化。",
          "duration": 5,
          "note": "放大结果区，确认任务已经完成。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "下一步",
          "caption": "现在，可以用自己的内容再试一次。",
          "duration": 4,
          "note": "回到完整界面，提示可继续练习。",
          "filter": "warm",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "tutorial-handcraft",
      "name": "手作教程·从材料到成品",
      "category": "操作教程",
      "description": "按材料、关键步骤、连接处理和成品检查组织手作演示。",
      "aspectRatio": "9:16",
      "accent": "#fb7185",
      "tags": [
        "手作",
        "步骤",
        "俯拍"
      ],
      "scenes": [
        {
          "title": "成品预览",
          "caption": "今天，做一个简单的小作品。",
          "duration": 4,
          "note": "用成品近景说明目标。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "材料准备",
          "caption": "先把材料摆齐。",
          "duration": 4,
          "note": "俯拍材料，标签与实际用料一致。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "基础步骤",
          "caption": "先完成主体的基本形状。",
          "duration": 6,
          "note": "让手部动作留在画面中心。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "细节处理",
          "caption": "连接和收边，慢一点完成。",
          "duration": 6,
          "note": "用近景展示容易忽略的操作。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "完成展示",
          "caption": "最后，看看它在日常里的样子。",
          "duration": 4,
          "note": "展示成品全貌与实际摆放。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "tutorial-setup",
      "name": "设备设置·首次使用",
      "category": "操作教程",
      "description": "以准备、连接、设置和复查完成一个设备的基础启用流程。",
      "aspectRatio": "16:9",
      "accent": "#a78bfa",
      "tags": [
        "设置",
        "设备",
        "首次使用"
      ],
      "scenes": [
        {
          "title": "确认对象",
          "caption": "先确认设备与需要的配件。",
          "duration": 4,
          "note": "拍清设备型号位置和实际配件。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "放置与连接",
          "caption": "把位置放好，再完成连接。",
          "duration": 6,
          "note": "展示线缆和接口，按设备说明操作。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "进入设置",
          "caption": "打开设置入口，逐项确认。",
          "duration": 6,
          "note": "录下实际界面，遮住个人信息。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "基础验证",
          "caption": "用一个简单动作验证是否就绪。",
          "duration": 5,
          "note": "展示真实可观察的结果。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "保存记录",
          "caption": "把这次设置的结果记下来。",
          "duration": 4,
          "note": "保留设置项摘要，便于后续复查。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "tutorial-troubleshoot",
      "name": "问题排查·逐项缩小范围",
      "category": "操作教程",
      "description": "先重现现象，再检查条件、调整一项设置并复测。",
      "aspectRatio": "16:9",
      "accent": "#fbbf24",
      "tags": [
        "排查",
        "复测",
        "教程"
      ],
      "scenes": [
        {
          "title": "重现现象",
          "caption": "先把遇到的现象记录下来。",
          "duration": 4,
          "note": "保留完整操作路径与可见错误。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "检查条件",
          "caption": "再检查当前的环境与连接。",
          "duration": 5,
          "note": "拍摄与问题直接相关的状态。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "定位一项",
          "caption": "一次，只调整一个可能的原因。",
          "duration": 6,
          "note": "清楚标明本次修改的选项。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "再次验证",
          "caption": "回到相同操作，重新试一次。",
          "duration": 6,
          "note": "采用与开头一致的条件复测。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "记录结论",
          "caption": "把有效步骤和仍待确认的地方写下。",
          "duration": 4,
          "note": "区分实际结果与推测原因。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "tutorial-shortcut",
      "name": "快捷操作·少走几步",
      "category": "操作教程",
      "description": "展示普通操作，再演示一个可复现的快捷方法。",
      "aspectRatio": "9:16",
      "accent": "#2dd4bf",
      "tags": [
        "快捷操作",
        "录屏",
        "效率"
      ],
      "scenes": [
        {
          "title": "日常操作",
          "caption": "这个动作，你可能经常要做。",
          "duration": 3,
          "note": "展示任务的真实使用场景。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "原来路径",
          "caption": "通常，我们会这样操作。",
          "duration": 5,
          "note": "完整记录普通路径，不人为拖慢。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "快捷入口",
          "caption": "试试这个更直接的入口。",
          "duration": 5,
          "note": "突出快捷方式的位置或按键。",
          "filter": "punch",
          "transitionOut": "none"
        },
        {
          "title": "再做一次",
          "caption": "用同一份内容，再操作一遍。",
          "duration": 5,
          "note": "确保演示前后任务完全相同。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "适用说明",
          "caption": "记住它适用的场景就够了。",
          "duration": 4,
          "note": "说明对应软件或设备版本。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "knowledge-analogy",
      "name": "概念讲解·一个生活类比",
      "category": "知识讲解",
      "description": "用生活物件类比抽象概念，并在结尾说明类比的边界。",
      "aspectRatio": "16:9",
      "accent": "#60a5fa",
      "tags": [
        "概念",
        "类比",
        "讲解"
      ],
      "scenes": [
        {
          "title": "提出概念",
          "caption": "这个概念，可以从生活里理解。",
          "duration": 4,
          "note": "用一句话和一个物件引入主题。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "熟悉场景",
          "caption": "先想一想这个熟悉的场景。",
          "duration": 5,
          "note": "展示类比场景中的角色和关系。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "关系对应",
          "caption": "把它们一一对应起来。",
          "duration": 6,
          "note": "用画面顺序说明对应关系。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "举一个例子",
          "caption": "用一个具体例子走一遍。",
          "duration": 6,
          "note": "选可观察、容易复现的例子。",
          "filter": "cool",
          "transitionOut": "none"
        },
        {
          "title": "说明边界",
          "caption": "类比帮助理解，也有自己的边界。",
          "duration": 4,
          "note": "点出类比无法覆盖的部分。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "knowledge-misunderstanding",
      "name": "误区拆解·先问再验证",
      "category": "知识讲解",
      "description": "将常见说法、观察依据和可确认结论分开呈现。",
      "aspectRatio": "9:16",
      "accent": "#f472b6",
      "tags": [
        "误区",
        "观察",
        "证据"
      ],
      "scenes": [
        {
          "title": "常见说法",
          "caption": "你也听过这样的说法吗？",
          "duration": 3,
          "note": "把待讨论的说法明确写出。",
          "filter": "punch",
          "transitionOut": "none"
        },
        {
          "title": "提出疑问",
          "caption": "先别急着下结论。",
          "duration": 4,
          "note": "给出需要核实的具体问题。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "查看依据",
          "caption": "我们看看能直接观察到什么。",
          "duration": 6,
          "note": "展示可追溯的材料或实际过程。",
          "filter": "cool",
          "transitionOut": "none"
        },
        {
          "title": "拆开理解",
          "caption": "把现象、条件和解释分别看。",
          "duration": 6,
          "note": "逐项对齐画面与文字，不跳过条件。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "留下结论",
          "caption": "能确认的写清楚，未知的继续保留。",
          "duration": 4,
          "note": "用简短字幕区分已知与未知。",
          "filter": "warm",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "knowledge-timeline",
      "name": "时间线故事·五个节点",
      "category": "知识讲解",
      "description": "用五个清楚的节点讲述一个项目、物件或个人经历的变化。",
      "aspectRatio": "16:9",
      "accent": "#fbbf24",
      "tags": [
        "时间线",
        "叙事",
        "节点"
      ],
      "scenes": [
        {
          "title": "最初起点",
          "caption": "故事，从这个起点开始。",
          "duration": 4,
          "note": "展示最早一份可用记录。",
          "filter": "retro",
          "transitionOut": "crossfade"
        },
        {
          "title": "第一次变化",
          "caption": "后来，出现了第一个变化。",
          "duration": 5,
          "note": "使用与节点对应的真实素材。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "关键转折",
          "caption": "这个节点，让方向发生改变。",
          "duration": 5,
          "note": "用对照画面表现转折。",
          "filter": "cool",
          "transitionOut": "fadeBlack"
        },
        {
          "title": "逐步形成",
          "caption": "变化一点点积累成现在的样子。",
          "duration": 6,
          "note": "选择能说明演进的连续记录。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "回到今天",
          "caption": "回看这些节点，也是在理解今天。",
          "duration": 4,
          "note": "以当前状态回应开场。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "knowledge-data",
      "name": "数据叙事·读懂一张图",
      "category": "知识讲解",
      "description": "先定义问题和统计口径，再读图并说明不确定性。",
      "aspectRatio": "16:9",
      "accent": "#2dd4bf",
      "tags": [
        "数据",
        "图表",
        "解释"
      ],
      "scenes": [
        {
          "title": "问题",
          "caption": "这张图，试着回答一个问题。",
          "duration": 4,
          "note": "写出问题，使用可读的大字图表。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "口径",
          "caption": "先看范围、单位和统计时间。",
          "duration": 5,
          "note": "逐项展示图表的必要标注。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "读趋势",
          "caption": "先看整体变化，再看局部差异。",
          "duration": 6,
          "note": "使用示例数据时明确标记为演示。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "找解释",
          "caption": "数字给出线索，解释还需要依据。",
          "duration": 6,
          "note": "把观察与可能原因分别写清。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "限制",
          "caption": "记住这张图没有回答的部分。",
          "duration": 4,
          "note": "列出样本或口径限制。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "knowledge-observe",
      "name": "观察实验·纸上小探索",
      "category": "知识讲解",
      "description": "以纸张折叠为观察对象，记录条件、过程和差异。",
      "aspectRatio": "4:5",
      "accent": "#c084fc",
      "tags": [
        "观察",
        "纸张",
        "实验记录"
      ],
      "scenes": [
        {
          "title": "提出问题",
          "caption": "同一张纸，换个折法会怎样？",
          "duration": 4,
          "note": "展示同样尺寸和材质的纸张。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "控制条件",
          "caption": "材料一样，只改变折叠方式。",
          "duration": 5,
          "note": "俯拍并排摆放，标记不同方案。",
          "filter": "cool",
          "transitionOut": "none"
        },
        {
          "title": "进行观察",
          "caption": "慢慢操作，把过程记录下来。",
          "duration": 6,
          "note": "采用同机位拍摄，保留完整动作。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "比较现象",
          "caption": "看看形状与使用方式的不同。",
          "duration": 6,
          "note": "用并排近景呈现可见差异。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "继续提问",
          "caption": "下一次，还可以改变哪个条件？",
          "duration": 4,
          "note": "把新的观察问题留在结尾。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "travel-citywalk",
      "name": "城市漫步·街角的一天",
      "category": "旅行记录",
      "description": "以起点、街道、细节、停留和归途讲述一次步行。",
      "aspectRatio": "9:16",
      "accent": "#fb923c",
      "tags": [
        "城市",
        "步行",
        "街景"
      ],
      "scenes": [
        {
          "title": "走出门",
          "caption": "今天，从这条街开始。",
          "duration": 4,
          "note": "拍出发点的环境和行走方向。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "沿路街景",
          "caption": "跟着街道的节奏，慢慢走。",
          "duration": 5,
          "note": "用中景表现街道层次。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "细节发现",
          "caption": "有些细节，走近才能看见。",
          "duration": 5,
          "note": "拍招牌、窗边或路面细节。",
          "filter": "retro",
          "transitionOut": "crossfade"
        },
        {
          "title": "短暂停留",
          "caption": "在这里，给自己留一点停顿。",
          "duration": 6,
          "note": "用稳定镜头记录一处停留。",
          "filter": "warm",
          "transitionOut": "fadeBlack"
        },
        {
          "title": "归途",
          "caption": "把今天的街角，带回记忆里。",
          "duration": 4,
          "note": "以回望或离开的方向收尾。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "travel-daytrip",
      "name": "一日出游·从出发到回程",
      "category": "旅行记录",
      "description": "以一天的行程节奏组织出发、到达、体验与回程。",
      "aspectRatio": "16:9",
      "accent": "#38bdf8",
      "tags": [
        "一日游",
        "行程",
        "回忆"
      ],
      "scenes": [
        {
          "title": "出发准备",
          "caption": "轻装出发，给今天留点空白。",
          "duration": 4,
          "note": "拍随身物品和出发环境。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "到达",
          "caption": "到达以后，先看看周围。",
          "duration": 5,
          "note": "用全景交代地点，不堆叠镜头。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "主要体验",
          "caption": "今天最想体验的，就在这里。",
          "duration": 6,
          "note": "展示行程中一项核心活动。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "意外收获",
          "caption": "计划之外，也遇到一点惊喜。",
          "duration": 5,
          "note": "拍一个临时发现的小场景。",
          "filter": "retro",
          "transitionOut": "crossfade"
        },
        {
          "title": "回程回顾",
          "caption": "一天不长，已经装满了片段。",
          "duration": 4,
          "note": "用车窗、夕光或脚步结束。",
          "filter": "warm",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "travel-road",
      "name": "沿途记录·公路与停靠",
      "category": "旅行记录",
      "description": "围绕出发、窗外、停靠点和终点，记录沿途变化。",
      "aspectRatio": "16:9",
      "accent": "#60a5fa",
      "tags": [
        "沿途",
        "车窗",
        "停靠"
      ],
      "scenes": [
        {
          "title": "路线起点",
          "caption": "这一段路，从这里开始。",
          "duration": 4,
          "note": "以静态出发画面交代路线。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "窗外变化",
          "caption": "窗外的颜色，正在慢慢变化。",
          "duration": 6,
          "note": "使用乘客视角记录沿途。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "停靠一站",
          "caption": "停下来，看看路边的风景。",
          "duration": 5,
          "note": "在停稳后的地点拍环境全景。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "沿路细节",
          "caption": "把路上的声音和细节也记下来。",
          "duration": 5,
          "note": "拍路标、光影与静态细节。",
          "filter": "retro",
          "transitionOut": "none"
        },
        {
          "title": "抵达",
          "caption": "到了，旅程也留下了自己的节奏。",
          "duration": 4,
          "note": "以目的地全景结束。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "travel-exhibition",
      "name": "展馆参观·跟着一条线索",
      "category": "旅行记录",
      "description": "用一个观察主题串起展馆里的空间、展项和个人感受。",
      "aspectRatio": "4:5",
      "accent": "#a78bfa",
      "tags": [
        "展馆",
        "空间",
        "观察"
      ],
      "scenes": [
        {
          "title": "入口",
          "caption": "从入口，进入另一种空间。",
          "duration": 4,
          "note": "拍开放参观区域的空间全貌。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "观察主题",
          "caption": "这一次，我想沿着这条线索看看。",
          "duration": 4,
          "note": "选择一个明确的参观主题。",
          "filter": "cool",
          "transitionOut": "none"
        },
        {
          "title": "重点展项",
          "caption": "在这一件作品前，多停留一会儿。",
          "duration": 6,
          "note": "使用允许拍摄的展项画面。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "空间细节",
          "caption": "展项之外，空间也在说话。",
          "duration": 5,
          "note": "拍走廊、光线和布展细节。",
          "filter": "warm",
          "transitionOut": "fadeBlack"
        },
        {
          "title": "离开展馆",
          "caption": "走出去，再回想刚才的发现。",
          "duration": 4,
          "note": "用出口或建筑外景完成收束。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "travel-nature",
      "name": "自然片刻·留白与呼吸",
      "category": "旅行记录",
      "description": "用远景、近景和微小动作营造安静的自然观察片段。",
      "aspectRatio": "16:9",
      "accent": "#4ade80",
      "tags": [
        "自然",
        "慢节奏",
        "留白"
      ],
      "scenes": [
        {
          "title": "远处景色",
          "caption": "先把视线放远一点。",
          "duration": 6,
          "note": "用稳定广角建立环境。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "近处细节",
          "caption": "再看看脚边的小小世界。",
          "duration": 5,
          "note": "拍叶片、石头或水面细节。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "微小动作",
          "caption": "风经过的时候，画面动了起来。",
          "duration": 6,
          "note": "记录树叶、云影或水纹的自然运动。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "静静停留",
          "caption": "不用赶路，就停在这一刻。",
          "duration": 6,
          "note": "保留较长的安静镜头。",
          "filter": "none",
          "transitionOut": "fadeBlack"
        },
        {
          "title": "告别",
          "caption": "把这一点安静，带回日常。",
          "duration": 4,
          "note": "回到环境远景或缓慢离开。",
          "filter": "retro",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "life-recipe",
      "name": "家常菜·五步厨房笔记",
      "category": "生活美食",
      "description": "从食材、准备、烹饪到装盘，以清楚顺序记录一份家常菜。",
      "aspectRatio": "9:16",
      "accent": "#fb923c",
      "tags": [
        "料理",
        "厨房",
        "步骤"
      ],
      "scenes": [
        {
          "title": "成品引入",
          "caption": "今天，给餐桌加一道家常味。",
          "duration": 4,
          "note": "先拍成品与餐桌环境。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "食材准备",
          "caption": "把这一餐的食材准备好。",
          "duration": 5,
          "note": "俯拍实际食材和用量标签。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "前期处理",
          "caption": "先处理食材，让步骤更顺手。",
          "duration": 6,
          "note": "拍清洗、分切或分装动作。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "烹饪过程",
          "caption": "按照自己的做法，慢慢完成。",
          "duration": 7,
          "note": "记录真实烹饪步骤与状态变化。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "装盘上桌",
          "caption": "装好盘，一起坐下来吃饭。",
          "duration": 4,
          "note": "用装盘细节和餐桌全景收尾。",
          "filter": "punch",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "life-morning",
      "name": "清晨咖啡·慢一点开始",
      "category": "生活美食",
      "description": "以准备、倒入、等待与小憩构成一段清晨生活记录。",
      "aspectRatio": "4:5",
      "accent": "#d6a56f",
      "tags": [
        "清晨",
        "咖啡",
        "生活"
      ],
      "scenes": [
        {
          "title": "晨光",
          "caption": "今天，从窗边的光开始。",
          "duration": 5,
          "note": "拍窗光落在桌面的静态画面。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "摆好器具",
          "caption": "把杯子和器具摆到顺手的位置。",
          "duration": 4,
          "note": "俯拍摆放动作，构图留白。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "制作片刻",
          "caption": "慢慢倒入，留意细小的变化。",
          "duration": 6,
          "note": "近拍水流与杯中变化。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "等待",
          "caption": "等一会儿，也是一段自己的时间。",
          "duration": 6,
          "note": "用稳定镜头保留等待的节奏。",
          "filter": "retro",
          "transitionOut": "none"
        },
        {
          "title": "开始一天",
          "caption": "喝一口，再开始今天。",
          "duration": 4,
          "note": "以杯子与手边物件收尾。",
          "filter": "warm",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "life-room",
      "name": "整理房间·给空间留白",
      "category": "生活美食",
      "description": "记录一处区域的分类、清理、归位和实际使用。",
      "aspectRatio": "9:16",
      "accent": "#2dd4bf",
      "tags": [
        "整理",
        "空间",
        "居家"
      ],
      "scenes": [
        {
          "title": "原始状态",
          "caption": "先记录这一角原来的样子。",
          "duration": 4,
          "note": "固定机位拍待整理区域。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "分类",
          "caption": "把常用、不常用和待处理分开。",
          "duration": 5,
          "note": "用实际物品演示分类。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "清理",
          "caption": "腾出来以后，再把表面整理好。",
          "duration": 6,
          "note": "拍连续清理动作和空出的空间。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "重新归位",
          "caption": "按使用习惯，给物品找位置。",
          "duration": 6,
          "note": "把高频物品放回方便取用的位置。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "使用验证",
          "caption": "最后，照平时的习惯用一次。",
          "duration": 4,
          "note": "回到同机位，演示实际使用。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "life-habit",
      "name": "习惯日记·一天一个小动作",
      "category": "生活美食",
      "description": "从提醒、开始、坚持过程到当天记录，保留真实日常。",
      "aspectRatio": "9:16",
      "accent": "#f472b6",
      "tags": [
        "习惯",
        "日记",
        "记录"
      ],
      "scenes": [
        {
          "title": "今日提醒",
          "caption": "今天，也给这件小事留点时间。",
          "duration": 4,
          "note": "展示当天的安排或手写提醒。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "开始行动",
          "caption": "先开始，不必一次做很多。",
          "duration": 5,
          "note": "用具体动作代替空泛口号。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "过程片段",
          "caption": "把注意力放回正在做的事情。",
          "duration": 6,
          "note": "记录过程中的一个完整小片段。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "完成记录",
          "caption": "做完以后，给今天留个记号。",
          "duration": 5,
          "note": "拍实际记录或收拾物品的动作。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "明日继续",
          "caption": "明天，再从这里继续。",
          "duration": 4,
          "note": "以合上本子或恢复日常收尾。",
          "filter": "warm",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "life-season-table",
      "name": "当季餐桌·一餐的颜色",
      "category": "生活美食",
      "description": "用颜色与摆放串起食材、准备和共享餐桌的生活样例。",
      "aspectRatio": "1:1",
      "accent": "#fbbf24",
      "tags": [
        "餐桌",
        "当季",
        "色彩"
      ],
      "scenes": [
        {
          "title": "餐桌全貌",
          "caption": "把这一季的颜色放上餐桌。",
          "duration": 4,
          "note": "俯拍整桌食物与器皿。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "食材颜色",
          "caption": "从食材本来的颜色开始。",
          "duration": 5,
          "note": "按色彩分组拍真实食材。",
          "filter": "punch",
          "transitionOut": "none"
        },
        {
          "title": "准备动作",
          "caption": "清洗、切配，一步步准备。",
          "duration": 6,
          "note": "用近景记录手部和食材变化。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "摆盘",
          "caption": "让不同颜色，在盘子里相遇。",
          "duration": 5,
          "note": "拍实际摆盘，避免过快跳切。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "一起用餐",
          "caption": "这一餐，留给一起坐下的人。",
          "duration": 4,
          "note": "以餐具和共享动作收尾。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "interview-guest",
      "name": "嘉宾开场·认识一个人",
      "category": "访谈播客",
      "description": "从一个具体问题认识嘉宾，以真实经历和当下想法建立人物。",
      "aspectRatio": "16:9",
      "accent": "#a78bfa",
      "tags": [
        "嘉宾",
        "人物",
        "访谈"
      ],
      "scenes": [
        {
          "title": "一句自述",
          "caption": "如果用一句话介绍自己，我会这样说。",
          "duration": 5,
          "note": "选嘉宾自然、完整的一句话。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "身份与场景",
          "caption": "这是我平时工作和生活的地方。",
          "duration": 5,
          "note": "用人物环境镜头补充背景。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "关键经历",
          "caption": "有一段经历，改变了我的想法。",
          "duration": 6,
          "note": "保留上下文，不剪成与原意相反的表述。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "当下关注",
          "caption": "现在，我把更多时间放在这件事上。",
          "duration": 6,
          "note": "配合与谈话直接相关的工作细节。",
          "filter": "cool",
          "transitionOut": "none"
        },
        {
          "title": "进入正题",
          "caption": "接下来，我们从这个问题聊起。",
          "duration": 4,
          "note": "回到人物稳定中景。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "interview-answer",
      "name": "问答精华·一个问题讲清楚",
      "category": "访谈播客",
      "description": "围绕一个问题保留回答、例子与限定条件，适合访谈短摘。",
      "aspectRatio": "9:16",
      "accent": "#38bdf8",
      "tags": [
        "问答",
        "精华",
        "短摘"
      ],
      "scenes": [
        {
          "title": "问题卡",
          "caption": "面对这个选择，你会先考虑什么？",
          "duration": 4,
          "note": "完整呈现采访者提出的问题。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "核心回答",
          "caption": "我会先弄清楚自己真正需要什么。",
          "duration": 6,
          "note": "选被访者原话，字幕以实际发言替换。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "具体例子",
          "caption": "比如这一次，我就是这样做的。",
          "duration": 6,
          "note": "保留能支持回答的具体经历。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "补充条件",
          "caption": "当然，不同情况下会有不同做法。",
          "duration": 5,
          "note": "保留回答中的限定与例外。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "回到问题",
          "caption": "知道自己的条件，选择才更清楚。",
          "duration": 4,
          "note": "用回答原意收束，避免额外断言。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "interview-perspectives",
      "name": "双人对谈·两种视角",
      "category": "访谈播客",
      "description": "将共同问题、两方经验和交汇点组成清楚的对话。",
      "aspectRatio": "16:9",
      "accent": "#f472b6",
      "tags": [
        "对谈",
        "双人",
        "视角"
      ],
      "scenes": [
        {
          "title": "共同问题",
          "caption": "同一个问题，我们有不同的经历。",
          "duration": 4,
          "note": "双人同框交代对谈关系。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "视角一",
          "caption": "从我的经历出发，我会先看这里。",
          "duration": 6,
          "note": "以第一位发言者的完整句子展开。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "视角二",
          "caption": "而在我的场景里，情况有些不同。",
          "duration": 6,
          "note": "保留第二位发言者的独立观点。",
          "filter": "cool",
          "transitionOut": "none"
        },
        {
          "title": "寻找交集",
          "caption": "也许，我们在这一点上是相通的。",
          "duration": 6,
          "note": "选双方真实回应的交汇片段。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "继续讨论",
          "caption": "把差异说清楚，对话就能继续。",
          "duration": 4,
          "note": "以自然回应或双人全景结束。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "interview-reading",
      "name": "读书对谈·从一句话聊起",
      "category": "访谈播客",
      "description": "以个人转述与阅读体会展开，展示书页、思考和实际联想。",
      "aspectRatio": "4:5",
      "accent": "#fbbf24",
      "tags": [
        "读书",
        "对谈",
        "思考"
      ],
      "scenes": [
        {
          "title": "阅读起点",
          "caption": "有一本书，让我们聊起这个话题。",
          "duration": 4,
          "note": "拍书籍外观或自己的阅读记录。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "个人转述",
          "caption": "用自己的话说，我理解的是这一点。",
          "duration": 6,
          "note": "以原创转述代替长段书页摘录。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "生活联想",
          "caption": "它让我想起生活中的这个场景。",
          "duration": 6,
          "note": "插入与讨论对应的日常画面。",
          "filter": "retro",
          "transitionOut": "crossfade"
        },
        {
          "title": "不同理解",
          "caption": "换一个角度，也可以这样理解。",
          "duration": 6,
          "note": "保留交流双方的不同解读。",
          "filter": "cool",
          "transitionOut": "none"
        },
        {
          "title": "开放问题",
          "caption": "读到这里，你会想到什么？",
          "duration": 4,
          "note": "用笔记和合上书本的动作收尾。",
          "filter": "warm",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "interview-listener",
      "name": "听众来信·认真回应",
      "category": "访谈播客",
      "description": "将匿名问题、理解、个人经验与可继续讨论的方向组织成回应。",
      "aspectRatio": "9:16",
      "accent": "#2dd4bf",
      "tags": [
        "来信",
        "回应",
        "交流"
      ],
      "scenes": [
        {
          "title": "问题摘要",
          "caption": "今天，我们回应一个具体的困惑。",
          "duration": 4,
          "note": "用匿名摘要展示问题，不暴露个人信息。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "确认处境",
          "caption": "先把当时的处境听完整。",
          "duration": 5,
          "note": "保留与问题有关的条件。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "分享经验",
          "caption": "在相似经历里，我尝试过这样做。",
          "duration": 6,
          "note": "将个人经验与通用结论分开。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "提出方向",
          "caption": "也许，可以先从这一步开始想。",
          "duration": 6,
          "note": "给出与本次讨论对应的小行动。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "留下空间",
          "caption": "每个人的答案，都需要结合自己的情况。",
          "duration": 4,
          "note": "以开放的回应结束。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "brand-team",
      "name": "团队故事·幕后的一天",
      "category": "企业品牌",
      "description": "用真实工作片段介绍团队协作、讨论和交付。",
      "aspectRatio": "16:9",
      "accent": "#60a5fa",
      "tags": [
        "团队",
        "幕后",
        "工作日"
      ],
      "scenes": [
        {
          "title": "一天开始",
          "caption": "一天的协作，从这张桌子开始。",
          "duration": 4,
          "note": "用办公环境或团队准备画面开场。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "明确目标",
          "caption": "先把今天要完成的事说清楚。",
          "duration": 5,
          "note": "拍真实任务讨论与板书。",
          "filter": "cool",
          "transitionOut": "none"
        },
        {
          "title": "各自行动",
          "caption": "每个人，都在推进自己负责的部分。",
          "duration": 6,
          "note": "展示不同岗位的实际工作。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "共同复查",
          "caption": "完成以后，再一起检查一遍。",
          "duration": 6,
          "note": "以评审、检查或交流细节呈现协作。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "交付片刻",
          "caption": "把今天的成果，交给下一个环节。",
          "duration": 4,
          "note": "展示可公开的交付物或收尾动作。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "brand-service",
      "name": "服务流程·从咨询到跟进",
      "category": "企业品牌",
      "description": "把咨询、确认、执行、验收与跟进讲成可理解的流程。",
      "aspectRatio": "16:9",
      "accent": "#2dd4bf",
      "tags": [
        "服务",
        "流程",
        "沟通"
      ],
      "scenes": [
        {
          "title": "初次沟通",
          "caption": "先听清楚，对方真正需要什么。",
          "duration": 5,
          "note": "展示可公开的沟通场景。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "确认方案",
          "caption": "把范围、步骤和时间说清楚。",
          "duration": 5,
          "note": "用示例方案说明确认环节。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "开展工作",
          "caption": "按确认的步骤，逐项推进。",
          "duration": 6,
          "note": "展示与服务直接相关的工作过程。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "共同检查",
          "caption": "交付前，一起核对约定的内容。",
          "duration": 6,
          "note": "拍实际检查动作，不虚构验收结论。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "后续联系",
          "caption": "服务之后，保留继续沟通的入口。",
          "duration": 4,
          "note": "以日程、记录或团队回应收尾。",
          "filter": "warm",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "brand-project",
      "name": "项目案例·问题到交付",
      "category": "企业品牌",
      "description": "用真实问题、约束、方案、执行和可观察结果呈现项目。",
      "aspectRatio": "16:9",
      "accent": "#a78bfa",
      "tags": [
        "案例",
        "项目",
        "过程"
      ],
      "scenes": [
        {
          "title": "原始问题",
          "caption": "项目开始时，我们面对的是这个问题。",
          "duration": 5,
          "note": "展示得到允许公开的原始状态。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "条件约束",
          "caption": "先明确范围和必须满足的条件。",
          "duration": 5,
          "note": "用简图或工作记录交代边界。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "形成方案",
          "caption": "围绕这些条件，方案逐渐形成。",
          "duration": 6,
          "note": "拍草图、模型或讨论过程。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "执行验证",
          "caption": "边执行，边检查实际表现。",
          "duration": 6,
          "note": "用真实过程记录支持说明。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "交付结果",
          "caption": "把完成的部分，与最初的问题对齐。",
          "duration": 5,
          "note": "用可观察结果收束，不编造业绩数字。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "brand-workday",
      "name": "岗位观察·认识一种工作",
      "category": "企业品牌",
      "description": "以工作环境、日常任务和协作场景介绍一个岗位。",
      "aspectRatio": "9:16",
      "accent": "#fb923c",
      "tags": [
        "岗位",
        "工作日常",
        "团队"
      ],
      "scenes": [
        {
          "title": "走近岗位",
          "caption": "今天，认识一种具体的工作。",
          "duration": 4,
          "note": "以人物与工作环境同框开场。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "开始准备",
          "caption": "正式开始前，需要做这些准备。",
          "duration": 5,
          "note": "拍实际工作台、工具与准备动作。",
          "filter": "cool",
          "transitionOut": "none"
        },
        {
          "title": "主要任务",
          "caption": "一天里，常见的任务是这些。",
          "duration": 6,
          "note": "选两到三个可公开的真实任务。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "协作场景",
          "caption": "很多工作，都需要彼此配合。",
          "duration": 6,
          "note": "展示交接、讨论与复核过程。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "个人感受",
          "caption": "关于这份工作，我最想分享的是这一点。",
          "duration": 5,
          "note": "保留受访者真实感受。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "brand-milestone",
      "name": "阶段回顾·项目的一小步",
      "category": "企业品牌",
      "description": "以阶段目标、关键动作和下一步形成简洁的团队回顾。",
      "aspectRatio": "1:1",
      "accent": "#fbbf24",
      "tags": [
        "阶段回顾",
        "里程碑",
        "项目"
      ],
      "scenes": [
        {
          "title": "阶段主题",
          "caption": "这一阶段，我们围绕一个目标前进。",
          "duration": 4,
          "note": "用本阶段实际工作画面引入。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "关键动作",
          "caption": "从这几个具体动作开始推进。",
          "duration": 6,
          "note": "展示与目标直接相关的行动。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "团队片段",
          "caption": "过程里，有讨论，也有调整。",
          "duration": 6,
          "note": "保留真实协作过程的细节。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "当前成果",
          "caption": "现在，先看看已经完成的部分。",
          "duration": 5,
          "note": "展示可公开且已完成的结果。",
          "filter": "punch",
          "transitionOut": "crossfade"
        },
        {
          "title": "下一步",
          "caption": "带着这些经验，继续下一步。",
          "duration": 4,
          "note": "用接下来的任务板或准备镜头收尾。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "event-birthday",
      "name": "生日记录·一个温暖的晚上",
      "category": "活动节庆",
      "description": "以准备、到来、祝福、分享和合影记录生日相聚。",
      "aspectRatio": "9:16",
      "accent": "#fb7185",
      "tags": [
        "生日",
        "聚会",
        "回忆"
      ],
      "scenes": [
        {
          "title": "准备",
          "caption": "把小小的心意，慢慢准备好。",
          "duration": 4,
          "note": "拍装饰、桌面与准备动作。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "相聚",
          "caption": "熟悉的人，陆续来到这里。",
          "duration": 5,
          "note": "记录自然到场和问候。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "祝福",
          "caption": "把今天的祝福，认真说出来。",
          "duration": 6,
          "note": "选择得到拍摄同意的祝福片段。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "分享",
          "caption": "一起分享，这一刻的快乐。",
          "duration": 5,
          "note": "拍分享食物和自然互动。",
          "filter": "punch",
          "transitionOut": "none"
        },
        {
          "title": "留下合影",
          "caption": "把今天，留在这一张画面里。",
          "duration": 4,
          "note": "用合影或环境收尾。",
          "filter": "warm",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "event-wedding",
      "name": "婚礼片段·相遇与承诺",
      "category": "活动节庆",
      "description": "用准备、相见、仪式、亲友和告别组织简短纪念片。",
      "aspectRatio": "16:9",
      "accent": "#d6a56f",
      "tags": [
        "婚礼",
        "纪念",
        "仪式"
      ],
      "scenes": [
        {
          "title": "静静准备",
          "caption": "这一刻到来之前，有许多细小准备。",
          "duration": 5,
          "note": "拍服饰、花束与场地细节。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "相见",
          "caption": "在人群与目光中，走向彼此。",
          "duration": 6,
          "note": "保留真实相见时的自然反应。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "仪式",
          "caption": "把此刻的心意，郑重说出口。",
          "duration": 7,
          "note": "选完整仪式动作，尊重原话。",
          "filter": "warm",
          "transitionOut": "fadeBlack"
        },
        {
          "title": "亲友",
          "caption": "这段记忆，也属于陪伴的人。",
          "duration": 5,
          "note": "记录得到同意的亲友互动。",
          "filter": "retro",
          "transitionOut": "crossfade"
        },
        {
          "title": "余韵",
          "caption": "从今天起，把日常一起走下去。",
          "duration": 5,
          "note": "用背影、场地或牵手细节收尾。",
          "filter": "warm",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "event-market",
      "name": "周末市集·摊位与相遇",
      "category": "活动节庆",
      "description": "从入口到摊位细节、手作交流和离场，记录市集氛围。",
      "aspectRatio": "9:16",
      "accent": "#fbbf24",
      "tags": [
        "市集",
        "周末",
        "交流"
      ],
      "scenes": [
        {
          "title": "走进市集",
          "caption": "周末，走进一场热闹的相遇。",
          "duration": 4,
          "note": "拍入口和整体动线。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "摊位一角",
          "caption": "每张桌子上，都有自己的小世界。",
          "duration": 5,
          "note": "选择允许拍摄的摊位细节。",
          "filter": "punch",
          "transitionOut": "none"
        },
        {
          "title": "制作过程",
          "caption": "停下来，看看一件东西怎样完成。",
          "duration": 6,
          "note": "记录摊主实际操作的片段。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "人与交流",
          "caption": "物件之外，还有认真交流的人。",
          "duration": 5,
          "note": "拍自然互动，避免遮挡通道。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "离开",
          "caption": "带走一份发现，也留下一点期待。",
          "duration": 4,
          "note": "以提袋、脚步或市集全景收尾。",
          "filter": "retro",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "event-wishes",
      "name": "节日祝福·把心意寄出去",
      "category": "活动节庆",
      "description": "以节日物件、准备动作、个人祝愿和共享时刻表达心意。",
      "aspectRatio": "1:1",
      "accent": "#f472b6",
      "tags": [
        "节日",
        "祝福",
        "心意"
      ],
      "scenes": [
        {
          "title": "节日气氛",
          "caption": "日历翻到这里，节日也走近了。",
          "duration": 4,
          "note": "用节日相关物件营造气氛。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "准备心意",
          "caption": "把想说的话，慢慢写下来。",
          "duration": 5,
          "note": "拍手写卡片或准备小礼物。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "一句祝愿",
          "caption": "愿日常里，总有值得期待的小事。",
          "duration": 5,
          "note": "配合干净稳定的画面。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "共享片刻",
          "caption": "也把这一点温暖，分享给身边的人。",
          "duration": 5,
          "note": "记录自然的赠送与相聚。",
          "filter": "retro",
          "transitionOut": "none"
        },
        {
          "title": "节日收尾",
          "caption": "祝你，拥有属于自己的好时光。",
          "duration": 4,
          "note": "以卡片、灯光或桌面静物收尾。",
          "filter": "warm",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "event-sports",
      "name": "运动日·从热身到掌声",
      "category": "活动节庆",
      "description": "以准备、出发、比赛片段和互相鼓励记录一场运动活动。",
      "aspectRatio": "16:9",
      "accent": "#4ade80",
      "tags": [
        "运动",
        "活动",
        "团队"
      ],
      "scenes": [
        {
          "title": "活动集合",
          "caption": "今天，一起走到场地上。",
          "duration": 4,
          "note": "用场地和集合画面交代活动。",
          "filter": "cool",
          "transitionOut": "none"
        },
        {
          "title": "准备开始",
          "caption": "做好准备，再迈出第一步。",
          "duration": 5,
          "note": "记录活动组织的实际准备环节。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "投入过程",
          "caption": "把注意力，放在眼前这一段。",
          "duration": 6,
          "note": "拍真实运动片段，不制造虚假比赛结果。",
          "filter": "punch",
          "transitionOut": "none"
        },
        {
          "title": "互相鼓励",
          "caption": "每一次加油，都被听见了。",
          "duration": 5,
          "note": "选自然鼓掌、协作和回应。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "结束回顾",
          "caption": "记住的不只是结果，还有一起参与。",
          "duration": 4,
          "note": "用合影或收拾场地结束。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "tech-game-highlight",
      "name": "游戏集锦·一次完整回合",
      "category": "游戏科技",
      "description": "以局势、决策、行动和回合结果呈现游戏片段。",
      "aspectRatio": "16:9",
      "accent": "#a78bfa",
      "tags": [
        "游戏",
        "回合",
        "集锦"
      ],
      "scenes": [
        {
          "title": "局势交代",
          "caption": "这一回合，先看看当前局势。",
          "duration": 4,
          "note": "保留游戏界面的必要信息。",
          "filter": "cool",
          "transitionOut": "none"
        },
        {
          "title": "决策瞬间",
          "caption": "接下来，选择从这里推进。",
          "duration": 4,
          "note": "用原始画面说明路线或操作。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "关键行动",
          "caption": "关键动作，就在这个时刻。",
          "duration": 6,
          "note": "保留连续操作，避免伪造连贯性。",
          "filter": "punch",
          "transitionOut": "flashWhite"
        },
        {
          "title": "回合结果",
          "caption": "行动结束，再看实际结果。",
          "duration": 5,
          "note": "展示真实回合结算或状态。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "个人复盘",
          "caption": "下一回合，还可以这样调整。",
          "duration": 4,
          "note": "用简短文字说明自己的复盘。",
          "filter": "cool",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "tech-gadget-tour",
      "name": "桌面设备·功能巡览",
      "category": "游戏科技",
      "description": "展示设备外观、接口、界面与一个实际任务。",
      "aspectRatio": "4:5",
      "accent": "#38bdf8",
      "tags": [
        "设备",
        "科技",
        "桌面"
      ],
      "scenes": [
        {
          "title": "设备全貌",
          "caption": "今天，看看桌面上的这件设备。",
          "duration": 4,
          "note": "拍完整外观与摆放位置。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "接口细节",
          "caption": "先把连接与操作的位置找清楚。",
          "duration": 5,
          "note": "拍实际接口与按键标识。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "界面体验",
          "caption": "打开以后，界面是这样的。",
          "duration": 6,
          "note": "录制真实界面，不伪造功能画面。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "完成任务",
          "caption": "用一个小任务，试试它的操作。",
          "duration": 6,
          "note": "完整展示一次基础任务。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "适用场景",
          "caption": "是否适合，仍要放回自己的使用场景。",
          "duration": 4,
          "note": "用桌面环境收束。",
          "filter": "cool",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "tech-update",
      "name": "版本更新·变化在哪里",
      "category": "游戏科技",
      "description": "用更新前后相同任务对照，说明新入口、变化和适用条件。",
      "aspectRatio": "16:9",
      "accent": "#2dd4bf",
      "tags": [
        "更新",
        "功能",
        "录屏"
      ],
      "scenes": [
        {
          "title": "更新主题",
          "caption": "这次更新，重点看看这几个变化。",
          "duration": 4,
          "note": "写明实际测试的版本。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "入口变化",
          "caption": "先找到新的操作入口。",
          "duration": 5,
          "note": "用真实录屏显示入口位置。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "功能演示",
          "caption": "在同一个任务里，试试新的做法。",
          "duration": 6,
          "note": "完整演示实际新增或变化的功能。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "前后对照",
          "caption": "把更新前后的操作放到一起看。",
          "duration": 6,
          "note": "保持输入内容与任务目标相同。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "适用条件",
          "caption": "使用前，再确认自己的版本与条件。",
          "duration": 4,
          "note": "列出已验证的适用范围。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "tech-desk-setup",
      "name": "桌搭记录·从布线到使用",
      "category": "游戏科技",
      "description": "以桌面需求为起点，展示摆放、布线、照明和真实使用。",
      "aspectRatio": "9:16",
      "accent": "#c084fc",
      "tags": [
        "桌搭",
        "布线",
        "工作空间"
      ],
      "scenes": [
        {
          "title": "桌面目标",
          "caption": "这一次，先让桌面更适合日常使用。",
          "duration": 4,
          "note": "拍桌面现状与常用物件。",
          "filter": "cool",
          "transitionOut": "none"
        },
        {
          "title": "摆放位置",
          "caption": "先按操作习惯安排位置。",
          "duration": 5,
          "note": "用实际使用动作检查摆放距离。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "整理线缆",
          "caption": "把线缆路径整理清楚。",
          "duration": 6,
          "note": "拍可公开的布线和固定过程。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "光线调整",
          "caption": "开灯以后，再看看屏幕与桌面的光。",
          "duration": 5,
          "note": "用实际环境画面展示照明。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "回到使用",
          "caption": "最终，还是要回到每天的操作。",
          "duration": 4,
          "note": "拍一段自然的工作或学习动作。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "tech-build-log",
      "name": "编程记录·一个功能的诞生",
      "category": "游戏科技",
      "description": "以需求、实现、问题、验证和演示记录一次小功能开发。",
      "aspectRatio": "16:9",
      "accent": "#4ade80",
      "tags": [
        "编程",
        "开发记录",
        "演示"
      ],
      "scenes": [
        {
          "title": "小需求",
          "caption": "今天，给这个项目加一个小功能。",
          "duration": 4,
          "note": "用草图或任务卡说明用户动作。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "开始实现",
          "caption": "先让最小的流程跑起来。",
          "duration": 6,
          "note": "录屏展示与需求相关的代码片段。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "遇到问题",
          "caption": "实际运行时，也发现了一处问题。",
          "duration": 5,
          "note": "展示真实错误现象，遮住敏感信息。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "修改验证",
          "caption": "根据现象修改，再回到同一场景验证。",
          "duration": 6,
          "note": "展示可复现的验证步骤。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "功能演示",
          "caption": "现在，把这个动作完整做一遍。",
          "duration": 5,
          "note": "以最终可用的用户流程收尾。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "education-lesson",
      "name": "课堂导入·从问题开始",
      "category": "教育校园",
      "description": "先提出可观察问题，再用例子和小练习进入学习主题。",
      "aspectRatio": "16:9",
      "accent": "#38bdf8",
      "tags": [
        "课堂",
        "导入",
        "练习"
      ],
      "scenes": [
        {
          "title": "引入问题",
          "caption": "看到这个画面，你会先问什么？",
          "duration": 4,
          "note": "选与课程主题直接相关的观察对象。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "生活关联",
          "caption": "这个问题，其实也出现在日常里。",
          "duration": 5,
          "note": "展示一个熟悉的生活例子。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "提出主题",
          "caption": "今天，我们一起弄清楚这一点。",
          "duration": 5,
          "note": "用简洁字幕写出学习主题。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "尝试思考",
          "caption": "先用自己的方法试着解释。",
          "duration": 6,
          "note": "留出可暂停思考的小任务。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "开始学习",
          "caption": "带着刚才的问题，继续往下看。",
          "duration": 4,
          "note": "回到主题对象，衔接正式内容。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "education-report",
      "name": "实验报告·过程与观察",
      "category": "教育校园",
      "description": "按研究问题、条件、记录、结果与下一步组织展示。",
      "aspectRatio": "16:9",
      "accent": "#2dd4bf",
      "tags": [
        "报告",
        "观察",
        "学习"
      ],
      "scenes": [
        {
          "title": "研究问题",
          "caption": "这次记录，想回答这个问题。",
          "duration": 4,
          "note": "用一句明确问题介绍任务。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "条件说明",
          "caption": "先把材料、方法和条件列清楚。",
          "duration": 5,
          "note": "拍真实材料与操作环境。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "过程记录",
          "caption": "按照约定的步骤，逐项记录。",
          "duration": 7,
          "note": "展示完整且可复核的实际步骤。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "观察结果",
          "caption": "把看到的现象，与原始记录对齐。",
          "duration": 6,
          "note": "使用真实记录，不补造结果。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "下一步",
          "caption": "仍有疑问的地方，留给下一次观察。",
          "duration": 4,
          "note": "列出尚未验证的问题。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "education-reading",
      "name": "阅读分享·我记住的三个片段",
      "category": "教育校园",
      "description": "以原创转述、个人感受和生活联想分享阅读经历。",
      "aspectRatio": "9:16",
      "accent": "#fbbf24",
      "tags": [
        "阅读",
        "分享",
        "笔记"
      ],
      "scenes": [
        {
          "title": "介绍阅读",
          "caption": "最近这次阅读，让我记住了几件事。",
          "duration": 4,
          "note": "拍书籍与自己的阅读笔记。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "片段一",
          "caption": "第一个，是一个让我停下来的问题。",
          "duration": 5,
          "note": "用自己的话转述所读内容。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "片段二",
          "caption": "第二个，是一种不同的观察角度。",
          "duration": 5,
          "note": "用原创图示或日常画面说明。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "片段三",
          "caption": "第三个，让我重新想起一段经历。",
          "duration": 6,
          "note": "联系个人真实经历，不替他人下结论。",
          "filter": "retro",
          "transitionOut": "none"
        },
        {
          "title": "阅读之后",
          "caption": "合上书以后，思考还可以继续。",
          "duration": 4,
          "note": "以笔记和自然合书动作收尾。",
          "filter": "warm",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "education-club",
      "name": "社团介绍·一起做点什么",
      "category": "教育校园",
      "description": "用活动、准备和协作片段介绍社团参与体验。",
      "aspectRatio": "9:16",
      "accent": "#fb7185",
      "tags": [
        "社团",
        "校园",
        "参与"
      ],
      "scenes": [
        {
          "title": "社团亮相",
          "caption": "在这里，我们一起做这件事。",
          "duration": 4,
          "note": "展示社团真实活动的全景。",
          "filter": "punch",
          "transitionOut": "crossfade"
        },
        {
          "title": "日常活动",
          "caption": "平时的相聚，常从一个小任务开始。",
          "duration": 5,
          "note": "拍一项典型活动的实际过程。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "幕后准备",
          "caption": "活动之前，也有认真准备的时间。",
          "duration": 6,
          "note": "用准备和练习片段补充真实体验。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "一起合作",
          "caption": "不同的人，把各自的想法带到一起。",
          "duration": 6,
          "note": "展示自然协作和交流。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "了解更多",
          "caption": "感兴趣的话，先来了解一次活动。",
          "duration": 4,
          "note": "预留真实活动安排与联系信息区。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "education-study",
      "name": "学习计划·一周的小安排",
      "category": "教育校园",
      "description": "把目标拆成任务、安排时间、练习与复查，适合学习记录。",
      "aspectRatio": "4:5",
      "accent": "#a78bfa",
      "tags": [
        "学习计划",
        "记录",
        "复习"
      ],
      "scenes": [
        {
          "title": "本周目标",
          "caption": "这一周，先把一个目标说清楚。",
          "duration": 4,
          "note": "用手写或电子计划展示实际目标。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "任务拆分",
          "caption": "把它拆成几件能完成的小事。",
          "duration": 5,
          "note": "拍任务清单，不制造过密日程。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "安排时间",
          "caption": "给每件事，留出真实可用的时间。",
          "duration": 5,
          "note": "用实际日程标注安排。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "练习片段",
          "caption": "按照计划，认真做完眼前这一段。",
          "duration": 6,
          "note": "记录一次具体学习或练习。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "周末复查",
          "caption": "完成与未完成，都如实记下来。",
          "duration": 4,
          "note": "以实际复查记录和下周调整收尾。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "community-recycle",
      "name": "分类记录·物品的下一站",
      "category": "公益服务",
      "description": "以日常废弃物的清理、查看说明与投放记录讲述分类习惯。",
      "aspectRatio": "9:16",
      "accent": "#4ade80",
      "tags": [
        "分类",
        "社区",
        "日常"
      ],
      "scenes": [
        {
          "title": "生活场景",
          "caption": "这些用完的物品，接下来去哪里？",
          "duration": 4,
          "note": "展示日常产生的真实物品。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "先做整理",
          "caption": "先把物品整理到便于辨认的状态。",
          "duration": 5,
          "note": "用实际清理和分开放置动作说明。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "查看规则",
          "caption": "分类之前，先看当地的投放说明。",
          "duration": 6,
          "note": "拍清当地设施的现行标识。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "按标识投放",
          "caption": "把每一件，送到对应的位置。",
          "duration": 6,
          "note": "记录按现场规则完成的动作。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "持续记录",
          "caption": "让这一点耐心，成为日常的一部分。",
          "duration": 4,
          "note": "以整洁的投放点或离开的脚步收尾。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "community-guide",
      "name": "社区指南·找到一个服务点",
      "category": "公益服务",
      "description": "以路线、入口、开放信息和办理动线制作实地服务指南。",
      "aspectRatio": "16:9",
      "accent": "#38bdf8",
      "tags": [
        "社区指南",
        "路线",
        "服务"
      ],
      "scenes": [
        {
          "title": "介绍服务",
          "caption": "今天，带你找到这个社区服务点。",
          "duration": 4,
          "note": "用现场全景说明服务点名称。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "到达路线",
          "caption": "先从这个容易辨认的位置出发。",
          "duration": 5,
          "note": "拍真实路口与公开路线标识。",
          "filter": "cool",
          "transitionOut": "none"
        },
        {
          "title": "入口位置",
          "caption": "走到这里，就能看到入口。",
          "duration": 5,
          "note": "展示实际入口和可见标识。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "现场信息",
          "caption": "开放安排和办理要求，以现场说明为准。",
          "duration": 6,
          "note": "拍摄当前公开信息，成片中标注记录日期。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "动线回顾",
          "caption": "把路线记住，下次就更容易找到。",
          "duration": 4,
          "note": "用外景或路线回望收尾。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "community-access",
      "name": "无障碍观察·一段实际路线",
      "category": "公益服务",
      "description": "记录真实路线中的坡道、入口和动线，保留日期与现场条件。",
      "aspectRatio": "16:9",
      "accent": "#2dd4bf",
      "tags": [
        "无障碍",
        "路线观察",
        "实地记录"
      ],
      "scenes": [
        {
          "title": "路线起点",
          "caption": "这一次，记录一段实际走过的路线。",
          "duration": 4,
          "note": "注明记录日期与起点。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "沿途条件",
          "caption": "沿途的地面和转折，是这样的。",
          "duration": 6,
          "note": "连续拍摄实际通行环境。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "入口观察",
          "caption": "到达入口，再看看坡道与门的位置。",
          "duration": 6,
          "note": "展示实际设施，不据此承诺所有人适用。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "内部动线",
          "caption": "进入之后，继续记录可见的动线。",
          "duration": 6,
          "note": "拍允许公开的走廊与标识。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "观察边界",
          "caption": "这是一份现场观察，变化后需要重新确认。",
          "duration": 4,
          "note": "汇总记录条件与仍待核实的部分。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "community-preparation",
      "name": "活动出行·出发前的小检查",
      "category": "公益服务",
      "description": "用物品、路线、集合信息与环境观察组织活动前准备提醒。",
      "aspectRatio": "9:16",
      "accent": "#fbbf24",
      "tags": [
        "出行准备",
        "活动",
        "提醒"
      ],
      "scenes": [
        {
          "title": "出发场景",
          "caption": "出发之前，给准备留一点时间。",
          "duration": 4,
          "note": "拍当天出行物品与环境。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "核对物品",
          "caption": "需要带的东西，再核对一遍。",
          "duration": 5,
          "note": "展示实际清单对应的物品。",
          "filter": "cool",
          "transitionOut": "crossfade"
        },
        {
          "title": "确认安排",
          "caption": "路线、时间和集合点，都确认清楚。",
          "duration": 6,
          "note": "使用活动组织方当前公开安排。",
          "filter": "none",
          "transitionOut": "none"
        },
        {
          "title": "留意环境",
          "caption": "到达现场，留意公开标识与提示。",
          "duration": 5,
          "note": "记录活动现场真实引导信息。",
          "filter": "warm",
          "transitionOut": "crossfade"
        },
        {
          "title": "互相照应",
          "caption": "准备充分，也记得和同伴保持联系。",
          "duration": 4,
          "note": "以集合或确认信息的自然动作收尾。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    },
    {
      "id": "community-volunteer",
      "name": "志愿日记·一次参与的过程",
      "category": "公益服务",
      "description": "从集合、分工、服务片段到收尾记录一次志愿参与。",
      "aspectRatio": "16:9",
      "accent": "#fb923c",
      "tags": [
        "志愿服务",
        "记录",
        "协作"
      ],
      "scenes": [
        {
          "title": "到达集合",
          "caption": "今天，和大家一起参与这项服务。",
          "duration": 4,
          "note": "用集合环境交代活动主题。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "明确分工",
          "caption": "先了解安排，再开始各自的工作。",
          "duration": 5,
          "note": "拍组织者的公开安排和准备过程。",
          "filter": "cool",
          "transitionOut": "none"
        },
        {
          "title": "服务片段",
          "caption": "认真完成，自己负责的这一部分。",
          "duration": 7,
          "note": "记录不涉及服务对象隐私的实际过程。",
          "filter": "none",
          "transitionOut": "crossfade"
        },
        {
          "title": "收尾整理",
          "caption": "结束之前，把现场恢复整齐。",
          "duration": 5,
          "note": "展示收拾、清点和交接动作。",
          "filter": "warm",
          "transitionOut": "none"
        },
        {
          "title": "记录感受",
          "caption": "把今天的感受，留给下一次参与。",
          "duration": 4,
          "note": "用自己的原创感言和环境镜头结束。",
          "filter": "none",
          "transitionOut": "none"
        }
      ]
    }
  ];

  catalog.forEach(function (template) {
    Object.freeze(template.tags);
    template.scenes.forEach(function (scene) { Object.freeze(scene); });
    Object.freeze(template.scenes);
    Object.freeze(template);
  });
  window.ZY = window.ZY || {};
  window.ZY.templateCatalog = Object.freeze(catalog);
})();

