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

    def test_general_review_uses_only_writing_and_structure(self):
        report = analyze_resume(SAMPLE_RESUME, "")
        self.assertEqual(report["mode"], "general")
        self.assertEqual(report["weights"], {"impact": 55, "structure": 45, "keywords": 0})
        self.assertEqual(report["overall_score"], round(0.55 * report["impact_score"] + 0.45 * report["structure_score"]))

    def test_duplicate_points_to_exact_source_line(self):
        bullet = "Worked on testing the new checkout page"
        resume = f"Experience\n- {bullet}\n\n- {bullet}\nSkills\nPython"
        report = analyze_resume(resume, "Requirements\nPython")
        fix = next(f for f in report["bullet_fixes"] if f["line"] == 4)
        self.assertEqual(fix["section"], "Experience")
        self.assertEqual(fix["original"], bullet)
        self.assertIn("Repeats the bullet on line 2", fix["issues"])
        evidence = next(k["evidence"] for k in report["keyword_details"] if k["keyword"] == "python")
        self.assertEqual(evidence, {"line": 6, "text": "Python"})

    def test_repeated_preferred_terms_keep_their_priority(self):
        report = analyze_resume("Skills\nExcel", "Requirements\n- Scheduling\nNice to have\n- Docker skills\n- Docker")
        terms = {k["keyword"]: k for k in report["keyword_details"]}
        self.assertEqual(terms["docker"]["importance"], "nice")
        self.assertEqual(terms["scheduling"]["importance"], "critical")

    def test_workshop_keeps_full_bullet_for_revision(self):
        long_text = "Responsible for reviewing " + "documents for the operations team " * 11
        report = analyze_resume("Experience\n- " + long_text, "")
        self.assertEqual(report["bullet_fixes"][0]["original"], long_text.strip())

    def test_recheck_updates_the_score_and_resolves_the_issue(self):
        baseline = analyze_resume("Experience\n- Worked on building internal dashboards", "")
        revised = analyze_resume("Experience\n- Built internal dashboards used by 12 support engineers", "")
        self.assertGreater(revised["overall_score"], baseline["overall_score"])
        self.assertEqual(revised["bullet_fixes"], [])

    def test_evidence_links_point_to_relevant_rewrite_lines(self):
        bullet = "Built a reporting tool for the team"
        resume = f"Experience\n- {bullet}\n- Worked on 12 projects for our clients\n- {bullet}"
        result = analyze_resume(resume, "")
        fixes = {fix["line"]: fix for fix in result["bullet_fixes"]}
        links = [action["source_line"] for action in result["actions"] if "source_line" in action]
        self.assertEqual(set(links), {2, 3, 4})
        self.assertTrue(all(line in fixes for line in links))
        repeated = next(a for a in result["actions"] if a["title"] == "Replace repeated bullets")
        self.assertEqual(repeated["source_line"], 4)

    def test_empty_job_does_not_crash(self):
        result = analyze_resume(SAMPLE_RESUME, "hello")
        self.assertEqual(result["keyword_coverage"]["total"], 0)


if __name__ == "__main__":
    unittest.main()
