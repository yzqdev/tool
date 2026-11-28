import { Command } from "commander";
import fse from "fs-extra";
import {
  deleteByExtension,
  genCodeDemo,
  genName,
  genTxt,
  getFolderSize,
  getFolderSizeUsePwsh,
  getLargeMd5,
  renameToTs,
  toWebp,
  transferToWebp,
} from "@/actions/file";

import inquirer from "inquirer";
import ora from "ora";
import pc from "picocolors";
import prettyBytes from "pretty-bytes";
import { WebpInterface } from "@/interfaces";
import { RenameOption } from "@/interfaces/Ioption";
import { formatDuring } from "@/utils/timeUtil";
import { exec } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);

interface CodeOption {
  path?: string | boolean;
}

const toErrorMessage = (err: unknown) =>
  err instanceof Error ? err.message : String(err);

export function FileCommand(program: Command): void {
  const fileCmd = program.command("file").description("一些文件操作");
  fileCmd
    .command("code")
    .option("-p, --path [path]", "路径,例子: ./res")
    .description("生成代码引用")
    .action((cmd: CodeOption) => {
      genCodeDemo(typeof cmd.path === "string" ? cmd.path : ".");
    });
  fileCmd
    .command("txt")
    .description("生成文本文件")
    .action(async () => {
      await genTxt("./");
    });
  fileCmd
    .command("name")
    .description("打印名字")
    .action(async () => {
      await genName("./");
    });
  fileCmd
    .command("rename")
    .option("-f, --from <file>", "输入文件")
    .option("-t, --to <file>", "输出文件")
    .description("转为ts")
    .action(async (options: RenameOption) => {
      const start = performance.now();
      const spinner = ora({
        discardStdin: false,
        text: pc.cyan(`重命名中\n`),
      }).start();
      try {
        await renameToTs("./", options);
        spinner.succeed(
          "重命名完毕,用时" + formatDuring(performance.now() - start),
        );
      } catch (err) {
        spinner.fail(pc.red(toErrorMessage(err)));
        process.exitCode = 1;
      }
    });
  fileCmd
    .command("md5 <file>")
    .description("获取md5")
    .action(async (file) => {
      console.log("计算文件md5");
      try {
        await getLargeMd5(file);
      } catch (err) {
        console.error(pc.red(toErrorMessage(err)));
        process.exitCode = 1;
      }
    });
  fileCmd
    .command("rm <ext> [dirPath]")
    .description("删除文件夹内某类型的文件: ext可以是 .js, .md, .go, .ts等等")
    .action(async (ext, dirPath) => {
      if (!ext.startsWith(".")) {
        console.log(pc.red("ext 应为带点的后缀,例如 .js、.md"));
        process.exitCode = 1;
        return;
      }
      const { confirm } = await inquirer.prompt([
        {
          type: "confirm",
          name: "confirm",
          message: `确认递归删除 ${dirPath ?? "./"} 下所有 ${ext} 文件?`,
          default: false,
        },
      ]);
      if (!confirm) return;
      await deleteByExtension(ext, dirPath);
    });
  fileCmd
    .command("webp [img]")
    .description("图片转换为webp")
    .option("-q, --quality <quality>", "质量 1-100", "90")
    .action((img: string | undefined, option: WebpInterface) => {
      if (img) {
        toWebp(img, option);
      } else {
        console.log("没有指定图片,转换当前目录下的图片");
        transferToWebp(".", option);
      }
    });
  fileCmd
    .command("lang <jsonFile>")
    .description("转换minecraft语言为provider")
    .action((jsonFile) => {
      let lang: Record<string, unknown>;
      try {
        lang = JSON.parse(fse.readFileSync(jsonFile).toString());
      } catch (err) {
        console.error(pc.red(`读取或解析 JSON 失败: ${toErrorMessage(err)}`));
        process.exitCode = 1;
        return;
      }
      const provider: string[] = [];
      Object.entries(lang).forEach(([k, v]) => {
        if (typeof v !== "string") {
          console.warn(pc.yellow(`跳过非字符串值: ${k}`));
          return;
        }
        provider.push(`add("${k}","${v}");\n`);
      });
      fse.writeFileSync("zh_cn.txt", provider.join(""));
    });
  fileCmd
    .command("folder [itemPath]")
    .description("powershell获取文件夹大小")
    .action(async (itemPath) => {
      try {
        const res = await getFolderSizeUsePwsh(itemPath ?? ".");
        console.log(res);
      } catch (err) {
        console.error(pc.red(toErrorMessage(err)));
        process.exitCode = 1;
      }
    });
  fileCmd
    .command("pw")
    .description("查看磁盘容量")
    .action(async () => {
      try {
        // wmic 在新版 Windows 11 已被移除,改用 PowerShell CIM
        const { stdout } = await execAsync(
          `powershell -NoProfile -Command "Get-CimInstance Win32_LogicalDisk | ForEach-Object { '{0},{1},{2}' -f $_.DeviceID.TrimEnd(':'), [math]::Round($_.Size/1GB,2), [math]::Round($_.FreeSpace/1GB,2) }"`,
        );
        const disks = stdout
          .trim()
          .split(/\r?\n/)
          .filter(Boolean)
          .map((line) => {
            const [Drive, SizeGB, FreeSpaceGB] = line.split(",");
            return {
              Drive,
              SizeGB: `${SizeGB} GB`,
              FreeSpaceGB: `${FreeSpaceGB} GB`,
            };
          });
        console.table(disks);
      } catch (err) {
        console.error(pc.red(`执行错误: ${toErrorMessage(err)}`));
        process.exitCode = 1;
      }
    });
  fileCmd
    .command("size [folder]")
    .description("查看文件夹大小")
    .action(async (folder) => {
      const start = performance.now();
      const spinner = ora({
        discardStdin: false,
        text: pc.cyan(`计算${folder ?? "当前"}文件夹大小中...\n`),
      }).start();
      try {
        const res = await getFolderSize(folder ?? "./");
        spinner.succeed(
          "查询完毕,用时" + formatDuring(performance.now() - start),
        );
        console.log(
          pc.cyan(`文件夹的大小是:`),
          prettyBytes(res.size, { locale: "zh" }),
        );
        console.log(pc.cyan(`文件数量:`), pc.green(`${res.num}`));
        console.log(pc.cyan(`文件夹数量:`), pc.green(`${res.folder}`));
      } catch (err) {
        spinner.fail(pc.red(toErrorMessage(err)));
        process.exitCode = 1;
      }
    });
}
