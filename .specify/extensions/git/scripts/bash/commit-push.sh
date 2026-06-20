#!/usr/bin/env bash
# commit-push.sh — git extension `after_implement` hook (bash parity).
#
# Stages all changes, commits, and (optionally) pushes the current branch to its remote,
# setting upstream on first push. Non-fatal by design; secrets-safe (pushes by remote NAME,
# never prints the remote URL).
#
# Usage: commit-push.sh [--json] [--message <subject>] [--trailer <line>] [--remote <name>] [--no-push] [message words]

set -euo pipefail

JSON=false
MESSAGE=""
TRAILER=""
REMOTE=""
NO_PUSH=false
STAGED_ONLY=false
REST=""

while [[ $# -gt 0 ]]; do
    case "$1" in
        --json) JSON=true; shift ;;
        --message) MESSAGE="${2:-}"; shift 2 ;;
        --trailer) TRAILER="${2:-}"; shift 2 ;;
        --remote) REMOTE="${2:-}"; shift 2 ;;
        --no-push) NO_PUSH=true; shift ;;
        --staged-only) STAGED_ONLY=true; shift ;;
        --help) echo "Usage: commit-push.sh [--json] [--message <subject>] [--trailer <line>] [--remote <name>] [--no-push] [--staged-only] [message words]"; exit 0 ;;
        *) REST="${REST:+$REST }$1"; shift ;;
    esac
done

find_repo_root() {
    local d="$PWD"
    while [[ "$d" != "/" ]]; do
        [[ -d "$d/.specify" ]] && { echo "$d"; return; }
        d="$(dirname "$d")"
    done
    echo "$PWD"
}

cfg() { # path key default
    local f="$1" key="$2" def="$3" line val
    [[ -f "$f" ]] || { echo "$def"; return; }
    line="$(grep -E "^[[:space:]]*${key}[[:space:]]*:" "$f" | head -n1 || true)"
    [[ -z "$line" ]] && { echo "$def"; return; }
    val="${line#*:}"
    val="$(echo "$val" | sed -E 's/[[:space:]]+#.*$//; s/^[[:space:]]+//; s/[[:space:]]+$//; s/^["'\'']//; s/["'\'']$//')"
    [[ -z "$val" ]] && echo "$def" || echo "$val"
}

REPO_ROOT="$(find_repo_root)"
cd "$REPO_ROOT"

CONFIG_PATH="$REPO_ROOT/.specify/extensions/git/git-config.yml"
PREFIX="$(cfg "$CONFIG_PATH" commit_message_prefix feat)"
CFG_REMOTE="$(cfg "$CONFIG_PATH" push_remote origin)"
AUTO_PUSH_RAW="$(cfg "$CONFIG_PATH" auto_push true)"
ADD_ALL_RAW="$(cfg "$CONFIG_PATH" commit_add_all true)"

AUTO_PUSH=true
case "${AUTO_PUSH_RAW,,}" in false|no|0) AUTO_PUSH=false ;; esac
[[ "$NO_PUSH" == "true" ]] && AUTO_PUSH=false
ADD_ALL=true
case "${ADD_ALL_RAW,,}" in false|no|0) ADD_ALL=false ;; esac
[[ "$STAGED_ONLY" == "true" ]] && ADD_ALL=false
[[ -z "$REMOTE" ]] && REMOTE="$CFG_REMOTE"

if ! command -v git >/dev/null 2>&1; then
    echo "[git] git is not installed or not on PATH; skipping commit/push." >&2
    exit 0
fi
if [[ "$(git rev-parse --is-inside-work-tree 2>/dev/null || true)" != "true" ]]; then
    echo "[git] Not inside a git repository; skipping commit/push." >&2
    exit 0
fi

BRANCH="$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "")"

if [[ -z "$MESSAGE" && -n "$REST" ]]; then MESSAGE="$REST"; fi
if [[ -z "$MESSAGE" ]]; then
    FEATURE_NAME="$BRANCH"
    FJ="$REPO_ROOT/.specify/feature.json"
    if [[ -f "$FJ" ]]; then
        fd="$(grep -oE '"feature_directory"[[:space:]]*:[[:space:]]*"[^"]*"' "$FJ" | sed -E 's/.*:[[:space:]]*"([^"]*)"/\1/' || true)"
        [[ -n "$fd" ]] && FEATURE_NAME="$(basename "$fd")"
    fi
    MESSAGE="${PREFIX}: ${FEATURE_NAME}"
fi

[[ "$ADD_ALL" == "true" ]] && git add -A >/dev/null 2>&1 || true

COMMITTED=false
if ! git diff --cached --quiet 2>/dev/null; then
    if [[ -n "$TRAILER" ]]; then
        git commit -m "$MESSAGE" -m "$TRAILER" >/dev/null 2>&1 && COMMITTED=true || echo "[git] Commit failed." >&2
    else
        git commit -m "$MESSAGE" >/dev/null 2>&1 && COMMITTED=true || echo "[git] Commit failed." >&2
    fi
else
    echo "[git] Nothing to commit (working tree clean)." >&2
fi
COMMIT="$(git rev-parse --short HEAD 2>/dev/null || echo "")"

PUSHED=false
if [[ "$AUTO_PUSH" == "true" ]]; then
    if ! git remote get-url "$REMOTE" >/dev/null 2>&1; then
        echo "[git] Remote '$REMOTE' not configured; committed locally but did not push." >&2
    elif git rev-parse --abbrev-ref --symbolic-full-name '@{u}' >/dev/null 2>&1; then
        git push >/dev/null 2>&1 && PUSHED=true || echo "[git] Push failed; commit saved locally." >&2
    else
        git push -u "$REMOTE" "$BRANCH" >/dev/null 2>&1 && PUSHED=true || echo "[git] Push failed; commit saved locally." >&2
    fi
fi

if [[ "$JSON" == "true" ]]; then
    printf '{"BRANCH":"%s","COMMIT":"%s","COMMITTED":%s,"PUSHED":%s,"REMOTE":"%s"}\n' "$BRANCH" "$COMMIT" "$COMMITTED" "$PUSHED" "$REMOTE"
else
    echo "BRANCH: $BRANCH"
    echo "COMMIT: $COMMIT"
    echo "COMMITTED: $COMMITTED"
    echo "PUSHED: $PUSHED"
fi
