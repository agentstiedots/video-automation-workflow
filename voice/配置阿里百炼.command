#!/bin/zsh
set -eu
unsetopt xtrace
umask 077

config_root="${XDG_CONFIG_HOME:-$HOME/.config}/liu-dadan"

read -r 'bailian_workspace?粘贴北京地域的 API Host 或业务空间 ID，然后按回车：'
bailian_workspace="${bailian_workspace#https://}"
bailian_workspace="${bailian_workspace%%/*}"
bailian_workspace="${bailian_workspace%.cn-beijing.maas.aliyuncs.com}"
if ! [[ "$bailian_workspace" =~ '^[[:alnum:]][[:alnum:]_-]*$' ]]; then
    print -u2 -- '请使用华北2（北京）控制台显示的 API Host 或业务空间 ID。'
    exit 1
fi

read -rs 'bailian_key?粘贴百炼 API Key，然后按回车。输入时屏幕不会显示字符：'
print
if ! [[ "$bailian_key" =~ '^[[:alnum:]_.-]{16,}$' ]]; then
    print -u2 -- '请输入控制台显示的完整 API Key。'
    exit 1
fi

mkdir -p -- "$config_root"
temp_config=$(mktemp "$config_root/.bailian.XXXXXXXX")
trap 'rm -f -- "$temp_config"' EXIT
printf 'DASHSCOPE_WORKSPACE_ID=%s\nDASHSCOPE_API_KEY=%s\n' "$bailian_workspace" "$bailian_key" > "$temp_config"
mv -f -- "$temp_config" "$config_root/bailian.env"
unset bailian_key
print -- '已保存到本机。回到 Codex 告诉我「百炼配好了」即可。'
