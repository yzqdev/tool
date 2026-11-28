import Table from "cli-table3";
import type { NameItem } from "@/constants/strs";
import {
  flutterCmd,
  genshinNames,
  otherNames,
  pnpmCmd,
  starrailNames,
  waveNames,
  yarnCmd,
} from "@/constants/strs";
export function yarnActions() {
  let table = new Table({ head: ["命令", "说明"] });
  table.push(...yarnCmd);
  console.log(table.toString());
}
export function npmActions() {
  let table = new Table({ head: ["命令", "说明"] });
  table.push(
    ["npm init", "初始化package.json"],
    ["npm install <pkg>", "安装包"],
    ["npm install <pkg> -g", "全局安装"],
    ["npm uninstall <pkg>", "卸载包"],
    ["npm update", "更新包"],
    ["npm outdated", "检查过期包"],
    ["npm run <script>", "运行脚本"],
  );
  console.log(table.toString());
}
export function pnpmCommands() {
  let table = new Table({ head: ["命令", "说明"] });
  table.push(...pnpmCmd);
  console.log(table.toString());
}
export function flutterCommands() {
  let table = new Table({ head: ["命令", "说明"] });
  table.push(...flutterCmd);

  console.log(table.toString());
}
export function nameCommands() {
  const all: NameItem[] = [
    ...genshinNames,
    ...starrailNames,
    ...waveNames,
    ...otherNames,
  ];
  const { en, zh } = all[Math.floor(Math.random() * all.length)];
  console.log(`${en} (${zh})`);
}
