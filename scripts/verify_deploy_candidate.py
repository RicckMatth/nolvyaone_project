#!/usr/bin/env python3
"""Fail-closed deploy provenance gate for HostGator release artifacts.

This validates the CI run against the CURRENT production branch, not the branch
of an earlier pull request. Does not read or modify production credentials.
"""
import json
import pathlib
import sys


def validate_candidate(run: dict, current_master_sha: str, repository: str) -> str:
    if not isinstance(run, dict):
        raise ValueError("CI response is not an object")
    if run.get("status") != "completed" or run.get("conclusion") != "success":
        raise ValueError("CI must be completed and successful")
    if run.get("path") != ".github/workflows/preproduction-checks.yml":
        raise ValueError("CI workflow is not the expected validation workflow")
    if run.get("event") != "push" or run.get("head_branch") != "master":
        raise ValueError("Only CI for push on master can authorize production")
    if (run.get("repository") or {}).get("full_name") != repository:
        raise ValueError("CI repository does not match the deploying repository")
    if (run.get("head_repository") or {}).get("full_name") != repository:
        raise ValueError("CI head repository mismatch")
    sha = run.get("head_sha")
    if not isinstance(sha, str) or len(sha) != 40 or any(c not in "0123456789abcdef" for c in sha):
        raise ValueError("CI head SHA is invalid")
    if not isinstance(current_master_sha, str) or sha != current_master_sha:
        raise ValueError("CI run is stale: SHA differs from current master")
    return "nolvya-release-" + sha


if __name__ == "__main__":
    if len(sys.argv) != 4:
        print("usage: verify_deploy_candidate.py ci-run.json master-sha repository", file=sys.stderr)
        sys.exit(2)
    try:
        run = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
        print(validate_candidate(run, sys.argv[2], sys.argv[3]))
    except (ValueError, OSError, json.JSONDecodeError) as error:
        print("DEPLOY BLOCKED: " + str(error), file=sys.stderr)
        sys.exit(1)
