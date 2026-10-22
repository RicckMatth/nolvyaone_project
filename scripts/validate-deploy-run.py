"""Validate CI provenance before downloading or publishing a production artifact."""
import re


def validate_run(run, repository, approved_sha):
    checks = [
        (bool(re.fullmatch(r'[0-9a-f]{40}', approved_sha)), 'Invalid approved SHA'),
        (run.get('status') == 'completed' and run.get('conclusion') == 'success', 'CI must succeed'),
        (run.get('path') == '.github/workflows/preproduction-checks.yml', 'Unexpected workflow'),
        (run.get('repository', {}).get('full_name') == repository, 'Unexpected repository'),
        (run.get('head_repository', {}).get('full_name') == repository, 'Unexpected source repository'),
        (run.get('head_branch') == 'master', 'Production requires master'),
        (run.get('event') in ('push', 'workflow_dispatch'), 'Pull request artifacts cannot be deployed'),
        (run.get('head_sha') == approved_sha, 'CI SHA differs from current approved master'),
    ]
    for passed, message in checks:
        if not passed:
            raise ValueError(message)
    return 'nolvya-release-' + approved_sha


if __name__ == '__main__':
    import json, sys
    with open(sys.argv[1], encoding='utf-8') as source:
        print(validate_run(json.load(source), sys.argv[2], sys.argv[3]))
