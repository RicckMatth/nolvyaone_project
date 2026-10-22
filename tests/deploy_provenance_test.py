import importlib.util
import unittest
from pathlib import Path
spec = importlib.util.spec_from_file_location('validator', Path(__file__).parents[1] / 'scripts/validate-deploy-run.py')
validator = importlib.util.module_from_spec(spec)
spec.loader.exec_module(validator)

class ProvenanceTest(unittest.TestCase):
    def setUp(self):
        self.sha = 'a' * 40
        self.repo = 'RicckMatth/nolvyaone_project'
        self.run = dict(status='completed', conclusion='success', path='.github/workflows/preproduction-checks.yml', repository=dict(full_name=self.repo), head_repository=dict(full_name=self.repo), head_branch='master', event='push', head_sha=self.sha)

    def test_master_push(self):
        self.assertEqual(validator.validate_run(self.run, self.repo, self.sha), 'nolvya-release-' + self.sha)

    def test_invalid_origins(self):
        for field, value in [('event', 'pull_request'), ('head_branch', 'feature'), ('head_sha', 'b' * 40), ('path', 'other.yml'), ('conclusion', 'failure'), ('status', 'in_progress'), ('head_repository', {'full_name': 'fork/repo'}), ('repository', {'full_name': 'other/repo'})]:
            with self.subTest(field=field), self.assertRaises(ValueError):
                validator.validate_run({**self.run, field: value}, self.repo, self.sha)

    def test_manual_master(self):
        validator.validate_run({**self.run, 'event': 'workflow_dispatch'}, self.repo, self.sha)

if __name__ == '__main__':
    unittest.main()
