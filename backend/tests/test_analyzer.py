import unittest

from analyzer import analyze_resume, count_metrics, outlook, stem
from tests.samples import SAMPLE_JOB, SAMPLE_RESUME


class AnalyzerTests(unittest.TestCase):
    def setUp(self):
        self.result = analyze_resume(SAMPLE_RESUME, SAMPLE_JOB)

    def test_scores_are_bounded(self):
        for key in ("overall_score", "keyword_score", "impact_score", "structure_score", "potential_score"):
            self.assertGreaterEqual(self.result[key], 0)
            self.assertLessEqual(self.result[key], 100)
        self.assertGreaterEqual(self.result["potential_score"], self.result["overall_score"])

    def test_outlook_sums_to_100(self):
        for score in range(0, 101, 5):
            self.assertEqual(sum(outlook(score).values()), 100)
            self.assertTrue(all(v >= 0 for v in outlook(score).values()))

    def test_missing_keywords_found(self):
        missing = {k["keyword"] for k in self.result["keyword_details"] if not k["matched"]}
        for expected in ("typescript", "sql", "docker", "aws"):
            self.assertIn(expected, missing)

    def test_matched_keywords_found(self):
        matched = {k["keyword"] for k in self.result["keyword_details"] if k["matched"]}
        self.assertIn("react", matched)

    def test_weak_phrases_flagged(self):
        weak = [f for f in self.result["bullet_fixes"] if any("Weak phrase" in i for i in f["issues"])]
        self.assertTrue(weak)

    def test_years_are_not_metrics(self):
        self.assertEqual(count_metrics("Joined in 2021 and left in 2023"), 0)
        self.assertEqual(count_metrics("Cut costs by 35% for 40,000 users"), 2)

    def test_stemmer_matches_variants(self):
        self.assertEqual(stem("testing"), stem("tested"))
        self.assertEqual(stem("apis"), stem("api"))

    def test_trailing_punctuation_does_not_break_match(self):
        result = analyze_resume("Skills\nI use Python.\nExperience\nBuilt things", "Python python python developer")
        matched = {k["keyword"] for k in result["keyword_details"] if k["matched"]}
        self.assertIn("python", matched)

    def test_empty_job_does_not_crash(self):
        result = analyze_resume(SAMPLE_RESUME, "hello")
        self.assertEqual(result["keyword_coverage"]["total"], 0)


if __name__ == "__main__":
    unittest.main()
