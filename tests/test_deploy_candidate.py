import copy
import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "scripts"))
from verify_deploy_candidate import validate_candidate

SHA = "a" * 40
REPO = "RicckMatth/nolvyaone_project"


class DeployGateTest(unittest.TestCase):
    def setUp(self):
        self.run = {
            "status": "completed",
            "conclusion": "success",
            "path": ".github/workflows/preproduction-checks.yml",
            "event": "push",
            "head_branch": "master",
            "repository": {"full_name": REPO},
            "head_repository": {"full_name": REPO},
            "head_sha": SHA,
        }

    def test_approved_current_master_push(self):
        self.assertEqual(validate_candidate(self.run, SHA, REPO), "nolvya-release-" + SHA)

    def test_old_master_commit_rejected(self):
        with self.assertRaisesRegex(ValueError, "stale"):
            validate_candidate(self.run, "b" * 40, REPO)

    def test_green_pull_request_rejected(self):
        self.run["event"] = "pull_request"
        with self.assertRaisesRegex(ValueError, "push"):
            validate_candidate(self.run, SHA, REPO)

    def test_manual_ci_run_rejected(self):
        self.run["event"] = "workflow_dispatch"
        with self.assertRaises(ValueError):
            validate_candidate(self.run, SHA, REPO)

    def test_fork_rejected(self):
        self.run["head_repository"]["full_name"] = "attacker/fork"
        with self.assertRaises(ValueError):
            validate_candidate(self.run, SHA, REPO)

    def test_failed_ci_rejected(self):
        self.run["conclusion"] = "failure"
        with self.assertRaises(ValueError):
            validate_candidate(self.run, SHA, REPO)

    def test_branch_rejected(self):
        self.run["head_branch"] = "feature/test"
        with self.assertRaises(ValueError):
            validate_candidate(self.run, SHA, REPO)

    def test_missing_head_repo_rejected(self):
        self.run.pop("head_repository")
        with self.assertRaises(ValueError):
            validate_candidate(self.run, SHA, REPO)


if __name__ == "__main__":
    unittest.main()
