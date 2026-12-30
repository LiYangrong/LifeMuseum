"""LifeMuseum · 典藏室（Archive Room）静态验收测试。

无需 Node / 浏览器即可运行，仅依赖 Python 标准库。
运行方式：  py tests/test_archive.py
"""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HTML_PATH = ROOT / "LifeMuseum-Archive.html"


def load_html() -> str:
    return HTML_PATH.read_text(encoding="utf-8")


def load_seed():
    """提取 <script type="application/json" id="seed-data"> 中的示例数据。"""
    html = load_html()
    m = re.search(
        r'<script type="application/json" id="seed-data">\s*(.*?)\s*</script>',
        html, re.S,
    )
    assert m, "未找到 seed-data JSON 脚本块"
    return json.loads(m.group(1))


class TestSeedData(unittest.TestCase):
    def setUp(self):
        self.books = load_seed()

    def test_book_count_within_spec(self):
        # 书架预置 4-6 个档案册
        self.assertTrue(4 <= len(self.books) <= 6, f"档案册数量应在 4-6 之间，实际 {len(self.books)}")

    def test_each_book_has_4_to_8_cards(self):
        for b in self.books:
            n = len(b["cards"])
            self.assertTrue(4 <= n <= 8, f"《{b['title']}》藏品数 {n} 不在 4-8 之间")

    def test_book_required_fields(self):
        for b in self.books:
            for k in ("id", "title", "subtitle", "spine", "slot", "cards"):
                self.assertIn(k, b, f"《{b.get('title')}》缺少字段 {k}")
            # slot 落在 8x10=80 网格内
            self.assertTrue(0 <= b["slot"] < 80, f"《{b['title']}》slot 越界: {b['slot']}")

    def test_card_required_fields(self):
        for b in self.books:
            for c in b["cards"]:
                for k in ("t", "y", "m", "c", "k"):
                    self.assertIn(k, c, f"《{b['title']}》的卡片缺少字段 {k}")
                # 颜色为 hex，几何类型在允许集合内
                self.assertRegex(c["c"], r"^#[0-9a-fA-F]{6}$")
                self.assertIn(c["k"], {"rings", "half", "grid", "bars", "diag", "dots", "arc", "blob"})

    def test_no_duplicate_slots(self):
        slots = [b["slot"] for b in self.books]
        self.assertEqual(len(slots), len(set(slots)), "多个档案册占用同一格")


class TestStructure(unittest.TestCase):
    def setUp(self):
        self.html = load_html()

    def test_required_ui_hooks_present(self):
        for hook in ("viewport", "shelf", "bookView", "bvPanel", "folds", "minimap",
                     "backBtn", "organizeToggle", "toExhibition", "toast", "foldDots"):
            self.assertIn(f'id="{hook}"', self.html, f"缺少必要元素 id={hook}")

    def test_interaction_constraints(self):
        # 性能约束：平移容器使用 CSS transform
        self.assertIn("translate3d", self.html, "平移应使用 CSS transform（translate3d）")
        # 禁止页面滚动条：视口使用 overflow hidden 并捕获指针
        self.assertIn("overflow:hidden", self.html.replace(" ", ""))

    def test_no_external_images(self):
        # 藏品用色块/几何图形占位，不依赖外部图片
        self.assertNotRegex(self.html, r'<img[^>]+src=["\']https?://', "不应引用外部图片")

    def test_send_to_exhibition_event(self):
        # 送往展览通过回调/事件传出
        self.assertIn("life-museum:send-to-exhibition", self.html, "缺少展览事件名")
        self.assertIn("onSendToExhibition", self.html, "缺少回调挂载点")

    def test_sample_data_blocks_count(self):
        # 8 列 × 10 行 = 80 槽位（大于屏幕尺寸，保证可平移探索）
        self.assertIn("cols: 8", self.html)
        self.assertIn("rows: 10", self.html)


class TestBootContract(unittest.TestCase):
    def setUp(self):
        self.html = load_html()

    def test_boot_marker_and_test_hook(self):
        # 页面自检标记 + 暴露测试钩子，供无头浏览器 / 未来自动化使用
        self.assertIn('data-boot="pending"', self.html)
        self.assertIn("dataset.boot", self.html)
        self.assertIn("window.__LM", self.html)


if __name__ == "__main__":
    unittest.main(verbosity=2)
