package hk.y0.webwindows.keyboard.core;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Small, offline, deterministic full-pinyin lexicon. No personal dictionary or learning. */
public final class PinyinEngine {
    private final Map<String, List<String>> words = new LinkedHashMap<>();

    public PinyinEngine() {
        add("ni", "你", "尼", "呢", "泥", "拟", "逆", "妮", "倪", "匿", "霓");
        add("hao", "好", "号", "浩", "豪", "毫", "耗");
        add("nihao", "你好");
        add("wo", "我", "握", "窝", "卧"); add("men", "们", "门", "闷");
        add("women", "我们"); add("nimen", "你们"); add("tamen", "他们", "她们", "它们");
        add("shi", "是", "时", "事", "市", "十", "使", "世", "师", "诗", "式", "试", "石");
        add("de", "的", "得", "德"); add("le", "了", "乐"); add("ma", "吗", "妈", "马", "嘛");
        add("zhong", "中", "种", "重", "钟"); add("guo", "国", "过", "果");
        add("zhongguo", "中国"); add("zhongwen", "中文"); add("wen", "文", "问", "闻", "温");
        add("jian", "见", "件", "间", "建", "简"); add("dan", "但", "单", "蛋");
        add("jianpan", "键盘"); add("pan", "盘", "判", "盼"); add("shuru", "输入");
        add("shu", "书", "数", "输", "树"); add("ru", "入", "如"); add("fa", "发", "法");
        add("shurufa", "输入法"); add("xie", "谢", "写", "些", "鞋"); add("xiexie", "谢谢");
        add("zai", "在", "再", "载"); add("zaijian", "再见"); add("ai", "爱", "矮", "哎");
        add("woaini", "我爱你"); add("xian", "先", "现", "线", "县"); add("xi'an", "西安");
        add("jin", "今", "进", "近", "金"); add("tian", "天", "田", "填");
        add("jintian", "今天"); add("ming", "明", "名", "命"); add("mingtian", "明天");
        add("tianqi", "天气"); add("qi", "气", "起", "七", "期"); add("hen", "很", "狠", "恨");
        add("gaoxing", "高兴"); add("gao", "高", "告", "搞"); add("xing", "行", "兴", "星", "性");
        add("pengyou", "朋友"); add("peng", "朋", "碰", "棚"); add("you", "有", "友", "又", "右");
        add("gongzuo", "工作"); add("gong", "工", "公", "共", "功"); add("zuo", "作", "做", "坐", "左");
        add("xuexi", "学习"); add("xue", "学", "雪", "血"); add("xi", "习", "西", "喜", "洗");
        add("dian", "点", "电", "店"); add("nao", "脑", "闹"); add("diannao", "电脑");
        add("shou", "手", "收", "首"); add("ji", "机", "几", "级", "记"); add("shouji", "手机");
        add("pingban", "平板"); add("ping", "平", "屏", "评"); add("ban", "板", "办", "半");
        add("ce", "测", "侧", "册"); add("ceshi", "测试"); add("bao", "包", "保", "报");
        add("cun", "存", "村", "寸"); add("baocun", "保存"); add("kai", "开", "凯");
        add("da", "大", "打", "达"); add("dakai", "打开"); add("guan", "关", "管", "观");
        add("bi", "比", "笔", "必"); add("guanbi", "关闭"); add("sou", "搜", "艘");
        add("suo", "所", "索", "锁"); add("sousuo", "搜索"); add("kong", "空", "控");
        add("ge", "个", "各", "格"); add("kongge", "空格"); add("hui", "会", "回", "灰");
        add("che", "车", "彻"); add("huiche", "回车"); add("tui", "退", "推"); add("tuige", "退格");
        add("yi", "一", "以", "已", "意"); add("er", "二", "而", "耳"); add("san", "三", "散");
        add("si", "四", "思", "死"); add("wu", "五", "无", "物"); add("liu", "六", "流", "留");
        add("ba", "八", "把", "吧"); add("jiu", "九", "就", "久");
        add("an", "安", "按", "暗"); add("e", "饿", "额", "俄"); add("o", "哦", "喔");
        add("en", "嗯", "恩"); add("lv", "绿", "旅", "律"); add("nv", "女");
    }

    private void add(String roman, String... candidates) { words.put(roman, Arrays.asList(candidates)); }

    public List<String> candidates(String raw) {
        String key = raw.toLowerCase(Locale.ROOT).replace("ü", "v");
        if (key.isEmpty()) return Collections.emptyList();
        LinkedHashSet<String> result = new LinkedHashSet<>();
        List<String> exact = words.get(key);
        if (exact != null) result.addAll(exact);
        // A bounded segmentation fallback makes known syllables usable in short new phrases.
        List<String> segments = segment(key, 0, new LinkedHashMap<>());
        if (exact == null && segments != null && segments.size() > 1) {
            StringBuilder phrase = new StringBuilder();
            for (String syllable : segments) phrase.append(words.get(syllable).get(0));
            result.add(phrase.toString());
        }
        return Collections.unmodifiableList(new ArrayList<>(result));
    }

    private List<String> segment(String key, int start, Map<Integer, List<String>> memo) {
        if (start == key.length()) return new ArrayList<>();
        if (key.charAt(start) == '\'') return segment(key, start + 1, memo);
        if (memo.containsKey(start)) return memo.get(start);
        for (int end = Math.min(key.length(), start + 6); end > start; end--) {
            String part = key.substring(start, end);
            if (!words.containsKey(part) || part.indexOf('\'') >= 0) continue;
            List<String> tail = segment(key, end, memo);
            if (tail != null) {
                List<String> answer = new ArrayList<>(); answer.add(part); answer.addAll(tail);
                memo.put(start, answer); return answer;
            }
        }
        memo.put(start, null); return null;
    }
}
