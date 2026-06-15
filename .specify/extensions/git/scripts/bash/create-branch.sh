#!/usr/bin/env bash
# create-branch.sh — git extension `before_specify` hook (bash parity).
#
# Creates (or switches to) a git branch for a new Spec Kit feature and prints
# JSON { "BRANCH_NAME": ..., "FEATURE_NUM": ... } so the specify command can
# reference the branch. Branch naming mirrors create-new-feature so the branch
# prefix matches the upcoming spec directory.
#
# Non-fatal by design: if git is unavailable or this is not a repository, the
# hook warns and exits 0 so the specify flow still proceeds.

set -euo pipefail

JSON=false
SHORT_NAME=""
BRANCH_NAME_OVERRIDE=""
NUMBER=0
NUMBERING_OVERRIDE=""
DESC=""

while [[ $# -gt 0 ]]; do
    case "$1" in
        --json) JSON=true; shift ;;
        --short-name) SHORT_NAME="${2:-}"; shift 2 ;;
        --branch-name) BRANCH_NAME_OVERRIDE="${2:-}"; shift 2 ;;
        --number) NUMBER="${2:-0}"; shift 2 ;;
        --timestamp) NUMBERING_OVERRIDE="timestamp"; shift ;;
        --sequential) NUMBERING_OVERRIDE="sequential"; shift ;;
        --help)
            echo "Usage: create-branch.sh [--json] [--short-name <name>] [--branch-name <full-name>] [--number N] [--timestamp|--sequential] <feature description>"
            exit 0 ;;
        *) DESC="${DESC:+$DESC }$1"; shift ;;
    esac
done

# --- helpers ---------------------------------------------------------------

find_repo_root() {
    local d="$PWD"
    while [[ "$d" != "/" ]]; do
        [[ -d "$d/.specify" ]] && { echo "$d"; return; }
        d="$(dirname "$d")"
    done
    echo "$PWD"
}

clean_branch_name() {
    echo "$1" | tr '[:upper:]' '[:lower:]' \
        | sed -E 's/[^a-z0-9]+/-/g; s/-{2,}/-/g; s/^-//; s/-$//'
}

branch_suffix() {
    local desc="$1"
    local stop=" i a an the to for of in on at by with from is are was were be been being have has had do does did will would should could can may might must shall this that these those my your our their want need add get set "
    local clean meaningful=() w
    clean="$(echo "$desc" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/ /g')"
    # shellcheck disable=SC2206
    local words=($clean)
    for w in "${words[@]}"; do
        [[ "$stop" == *" $w "* ]] && continue
        if [[ ${#w} -ge 3 ]]; then
            meaningful+=("$w")
        elif [[ "$desc" =~ (^|[^A-Za-z])${w^^}($|[^A-Za-z]) ]]; then
            meaningful+=("$w")
        fi
    done
    local count=${#meaningful[@]}
    if (( count > 0 )); then
        local max=3
        (( count == 4 )) && max=4
        local out="" i=0
        for w in "${meaningful[@]}"; do
            (( i >= max )) && break
            out="${out:+$out-}$w"
            ((i++))
        done
        echo "$out"
    else
        clean_branch_name "$desc" | cut -d- -f1-3
    fi
}

highest_num_from_specs() {
    local specs="$1" highest=0 name n
    [[ -d "$specs" ]] || { echo 0; return; }
    for dir in "$specs"/*/; do
        [[ -d "$dir" ]] || continue
        name="$(basename "$dir")"
        if [[ "$name" =~ ^([0-9]{3,})- ]] && [[ ! "$name" =~ ^[0-9]{8}-[0-9]{6}- ]]; then
            n=$((10#${BASH_REMATCH[1]}))
            (( n > highest )) && highest=$n
        fi
    done
    echo "$highest"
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

# --- resolve repo + config -------------------------------------------------

REPO_ROOT="$(find_repo_root)"
cd "$REPO_ROOT"

CONFIG_PATH="$REPO_ROOT/.specify/extensions/git/git-config.yml"
BRANCH_PREFIX="$(cfg "$CONFIG_PATH" branch_prefix "")"
BRANCH_NUMBERING="$(cfg "$CONFIG_PATH" branch_numbering inherit)"
BRANCH_BASE="$(cfg "$CONFIG_PATH" branch_base "")"
ALLOW_EXISTING_RAW="$(cfg "$CONFIG_PATH" allow_existing true)"
ALLOW_EXISTING=true
case "${ALLOW_EXISTING_RAW,,}" in false|no|0) ALLOW_EXISTING=false ;; esac

[[ -n "$NUMBERING_OVERRIDE" ]] && BRANCH_NUMBERING="$NUMBERING_OVERRIDE"

if [[ -z "$BRANCH_NUMBERING" || "$BRANCH_NUMBERING" == "inherit" ]]; then
    BRANCH_NUMBERING="sequential"
    INIT_OPTIONS="$REPO_ROOT/.specify/init-options.json"
    if [[ -f "$INIT_OPTIONS" ]]; then
        fn="$(grep -oE '"feature_numbering"[[:space:]]*:[[:space:]]*"[^"]*"' "$INIT_OPTIONS" | sed -E 's/.*:[[:space:]]*"([^"]*)"/\1/' || true)"
        [[ -z "$fn" ]] && fn="$(grep -oE '"branch_numbering"[[:space:]]*:[[:space:]]*"[^"]*"' "$INIT_OPTIONS" | sed -E 's/.*:[[:space:]]*"([^"]*)"/\1/' || true)"
        [[ -n "$fn" ]] && BRANCH_NUMBERING="$fn"
    fi
fi

# --- ensure git available + inside a work tree -----------------------------

if ! command -v git >/dev/null 2>&1; then
    echo "[git] git is not installed or not on PATH; skipping branch creation." >&2
    exit 0
fi

if [[ "$(git rev-parse --is-inside-work-tree 2>/dev/null || true)" != "true" ]]; then
    echo "[git] Not inside a git repository; skipping branch creation. Run 'git init' to enable this hook." >&2
    exit 0
fi

# --- compute branch name ---------------------------------------------------

FEATURE_NUM=""
if [[ -n "$BRANCH_NAME_OVERRIDE" ]]; then
    FINAL_BRANCH="$BRANCH_NAME_OVERRIDE"
    if [[ "$FINAL_BRANCH" =~ ^([0-9]{3,})- ]]; then FEATURE_NUM="${BASH_REMATCH[1]}"
    elif [[ "$FINAL_BRANCH" =~ ^([0-9]{8}-[0-9]{6}) ]]; then FEATURE_NUM="${BASH_REMATCH[1]}"; fi
else
    if [[ -n "$SHORT_NAME" ]]; then
        SUFFIX="$(clean_branch_name "$SHORT_NAME")"
    elif [[ -n "$DESC" ]]; then
        SUFFIX="$(branch_suffix "$DESC")"
    else
        echo "[git] No feature description, --short-name, or --branch-name provided; skipping branch creation." >&2
        exit 0
    fi

    if [[ "$BRANCH_NUMBERING" == "timestamp" ]]; then
        FEATURE_NUM="$(date +%Y%m%d-%H%M%S)"
    else
        if [[ "$NUMBER" -eq 0 ]]; then
            NUMBER=$(( $(highest_num_from_specs "$REPO_ROOT/specs") + 1 ))
        fi
        FEATURE_NUM="$(printf '%03d' "$NUMBER")"
    fi
    FINAL_BRANCH="${BRANCH_PREFIX}${FEATURE_NUM}-${SUFFIX}"
fi

# GitHub enforces a 244-byte branch-name limit.
if (( ${#FINAL_BRANCH} > 244 )); then
    FINAL_BRANCH="${FINAL_BRANCH:0:244}"
    FINAL_BRANCH="${FINAL_BRANCH%-}"
    echo "[git] Branch name exceeded 244 bytes; truncated to: $FINAL_BRANCH" >&2
fi

# --- create or switch ------------------------------------------------------

CURRENT_BRANCH="$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "")"
ACTION=""
if [[ "$CURRENT_BRANCH" == "$FINAL_BRANCH" ]]; then
    ACTION="already-on"
elif git show-ref --verify --quiet "refs/heads/$FINAL_BRANCH"; then
    if [[ "$ALLOW_EXISTING" != "true" ]]; then
        echo "[git] Branch '$FINAL_BRANCH' already exists and allow_existing is false; staying on '$CURRENT_BRANCH'." >&2
        exit 0
    fi
    if ! git checkout "$FINAL_BRANCH" >/dev/null 2>&1; then
        echo "[git] Could not switch to existing branch '$FINAL_BRANCH'; staying on '$CURRENT_BRANCH'." >&2
        exit 0
    fi
    ACTION="switched"
else
    if [[ -n "$BRANCH_BASE" ]]; then
        git checkout -b "$FINAL_BRANCH" "$BRANCH_BASE" >/dev/null 2>&1 || { echo "[git] Could not create branch '$FINAL_BRANCH'; staying on '$CURRENT_BRANCH'." >&2; exit 0; }
    else
        git checkout -b "$FINAL_BRANCH" >/dev/null 2>&1 || { echo "[git] Could not create branch '$FINAL_BRANCH'; staying on '$CURRENT_BRANCH'." >&2; exit 0; }
    fi
    ACTION="created"
fi

# --- output ----------------------------------------------------------------

if [[ "$JSON" == "true" ]]; then
    printf '{"BRANCH_NAME":"%s","FEATURE_NUM":"%s","ACTION":"%s"}\n' "$FINAL_BRANCH" "$FEATURE_NUM" "$ACTION"
else
    echo "BRANCH_NAME: $FINAL_BRANCH"
    echo "FEATURE_NUM: $FEATURE_NUM"
    echo "ACTION: $ACTION"
fi
