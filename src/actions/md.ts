import fs from "node:fs";
import axios from "axios";

import crypto from "crypto";
import mime from "mime";

import pc from "picocolors";
import path from "node:path";
import { DirPath, SingleDirPath } from "@/interfaces/mdInterface";
import { existsSync } from "node:fs";
import { readdir, readFile, stat, writeFile, mkdir } from "node:fs/promises";

/**
 * 每个文件夹都生成README.md
 * @param inputPath
 */
export async function genReadme(inputPath: string) {
  //1.接受命令行命令
  //3.判断路径是否存在
  //2.修正路径
  //[2]是输入的路径名
  if (!inputPath) {
    //判断有没有输入内容
    throw new Error("请输入文件夹！");
  }
  //转换路径格式为绝对路径

  //输入的路径存在就执行递归
  try {
    if (!existsSync(inputPath)) {
      throw new Error(`路径不存在: ${inputPath}`);
    }
    await genReadmeFiles(inputPath);
  } catch (err) {
    console.log(err);
  }

  async function genReadmeFiles(filePath: string) {
    let state = await stat(filePath);
    if (state.isFile()) {
      //是文件
      // console.log(filePath);
    } else if (state.isDirectory() && !filePath.includes("vuepress")) {
      //是文件夹
      //先读取

      if (existsSync(path.resolve(filePath, "README.md"))) {
        console.log(`${filePath}已经有readme了`);
      } else {
        let fileName = "README.md";
        let content = "# " + filePath.split(path.sep).pop();
        await writeFile(
          path.join(filePath, fileName),
          `\n---\nindex: false\n---\n` + content,
        );
      }
      let files = await readdir(filePath);
      for (const file of files) {
        //   console.log(path.join(filePath, file) + "，file");

        await genReadmeFiles(path.join(filePath, file));
      }
    }
  }
}

/**
 * 遍历所有文件夹生成目录readme
 * @param inputPath
 */
export async function genRecurseReadme(inputPath: string) {
  async function readFileList(dir: string, filesList: SingleDirPath[] = []) {
    const files = await readdir(dir);
    let dirPath: SingleDirPath = {
      name: path.resolve(dir).split(path.sep).pop()!,
      files: [],
    };
    for (const item of files) {
      let fullPath = path.join(dir, item);
      const fileStat = await stat(fullPath);

      if (fileStat.isDirectory() && item != "res" && item != ".vuepress") {
        console.log(path.join(dir, item));
        console.log("files=", filesList);
        await readFileList(path.join(dir, item), filesList); //递归读取文件
      } else {
        if (path.extname(item) == ".md") {
          dirPath.files.push(fullPath.split(path.sep).join("/"));
        }
        // filesList.push(fullPath.replace("\\", "/"));
      }
    }
    filesList.push(dirPath);
    return filesList;
  }

  let filesList: SingleDirPath[] = [];
  await readFileList(inputPath, filesList);
  console.log("filelist=", filesList);
  let md = "";
  let head = path.resolve().split(path.sep).pop();
  for (let link of filesList) {
    md += `\n## ${link.name}\n\n`;
    for (let file of link.files) {
      let data = await readFile(file);
      let pattern = /# [\S]{0,20}/;
      if (pattern.test(data.toString())) {
        md += `- [${data.toString().match(pattern)![0].slice(2)}](./${file})\n`;
      }
    }
  }

  let fileName = "README.md";
  let finalMd = `# ${head}\n` + md;
  try {
    await writeFile(fileName, finalMd);
    //文件写入成功。
    console.log(`${fileName}创建成功`);
  } catch (err) {
    console.error(err);
  }
}

export async function genSingleReadme(inputPath: string) {
  async function readFileList(dir: string, filesList: DirPath[] = []) {
    const files = await readdir(dir);
    let dirPath: DirPath = {
      name: path.resolve().split(path.sep).pop(),
      files: [],
    };
    for (const item of files) {
      let fullPath = path.join(dir, item);
      const fileStat = await stat(fullPath);
      // console.log(path.extname(item));
      // console.log(fullPath);
      if (
        fileStat.isDirectory() ||
        path.extname(item).toLowerCase() != ".md" ||
        item.toLowerCase() == "readme.md"
      ) {
        //   console.log("not markdown", item.toString());
      } else {
        let data = await readFile(fullPath);
        let pattern = /# \S{0,20}/;
        if (pattern.test(data.toString())) {
          dirPath.files.push({
            content: data.toString().match(pattern)![0].slice(2),
            filename: fullPath.split(path.sep).join("/"),
          });
        } else {
          console.log(fullPath);
          dirPath.files.push({
            content: fullPath.split(".")[0],
            filename: fullPath.split(path.sep).join("/"),
          });
        }

        // filesList.push(fullPath.replace("\\", "/"));
      }
    }
    filesList.push(dirPath);
    return filesList;
  }

  let filesList: DirPath[] = [];
  await readFileList(inputPath, filesList);

  let mdContent = "";
  for (let link of filesList) {
    mdContent += `\n# ${link.name}\n\n## 目录\n\n`;
    for (let file of link.files) {
      mdContent += `- [${file.content}](./${file.filename})\n`;
    }
  }

  console.log(mdContent);
  let fileName = "README.md";
  try {
    await writeFile(fileName, mdContent);
    //文件写入成功。
    console.log(`${fileName}创建成功`);
  } catch (err) {
    console.error(err);
  }
}

export async function getAllMarkdowns(inputPath: any) {
  async function readFileList(dir: string, filesList: string[] = []) {
    const files = await readdir(dir);
    let dirPath = { name: path.resolve().split(path.sep).pop(), files: [] };
    for (const item of files) {
      let fullPath = path.join(dir, item);
      const fileStat = await stat(fullPath);
      if (fileStat.isDirectory() || path.extname(item).toLowerCase() != ".md") {
        //   console.log("not markdown", item.toString());
      } else {
        filesList.push(fullPath.split(path.sep).join("/"));
      }
    }
    // filesList.push(dirPath);
    return filesList;
  }

  let filesList: string[] = [];
  await readFileList(inputPath, filesList);
  console.log(filesList);

  writeFile("filelist.txt", filesList.join(`\n`), { encoding: "utf-8" })
    .then(() => {
      console.log("success");
    })
    .catch((e) => {
      console.log(e);
    });
}

/**
 * 把markdown里面的文件下载到本地
 * @param file markdown文件
 */
export async function genMarkdownImgs(file: string) {
  let beforeName = path.resolve(process.cwd(), file);
  let backupFile = `${path.basename(beforeName, ".md")}.bak.md`;
  let dataString = (await readFile(beforeName)).toString();
  let fileStr = {
    beforeContent: dataString,
    afterContent: dataString,
  };
  let reg = new RegExp(/!\[.*\]\(.+\)/, "gi");
  let imgFolder = "img";

  let imgs: string[] = dataString.match(reg) ?? [];
  if (!existsSync(imgFolder)) {
    await mkdir(imgFolder);
  }
  for (let item of imgs) {
    try {
      let uri = replacerMdTagToUrl(item);
      console.log("图片url=>", pc.cyan(`${uri}`));
      let fileId = replacerFileName(item);
      let arr = await downloadImage(uri, imgFolder, fileId);
      console.log(pc.red(`${item}=>${arr}`));
      fileStr.afterContent = fileStr.afterContent.replace(item, arr);
    } catch (e) {
      console.error(pc.red(`下载图片失败: ${item}`), e);
    }
  }

  await writeFile(backupFile, fileStr.beforeContent);
  await writeFile(beforeName, fileStr.afterContent);
  function replacerMdTagToUrl(urlString: string) {
    let reg = new RegExp(/\((.+)\)/, "g");
    let pureUrl = reg.exec(urlString)![0];
    let httpStr = pureUrl.slice(1, pureUrl.length - 1);
    if (!httpStr.includes("http")) {
      httpStr = `https://${pureUrl}`;
    }
    return httpStr;
  }

  /**
   * 生成如下的格式(1624847415629-4a7a5f1e-7644-4370-9ed7-e1f83ce4873f.png)
   * @param {s} fileName
   * @returns
   */
  function replacerFileName(fileName: string) {
    let finalName = crypto.createHash("md5").update(fileName).digest("hex");
    return finalName;
  }

  /**
   * 下载文件
   * @param url 下载图片地址
   * @param folder 文件地址
   * @param fileId
   */
  async function downloadImage(
    url: string,
    folder: string,
    fileId: string,
  ): Promise<string> {
    if (!url.includes("http")) {
      url = "https://" + url;
    }

    const response = await axios.get(url, { responseType: "arraybuffer" });
    const contentType = response.headers["content-type"] || "image/png";
    const ext = mime.getExtension(contentType) || "png";
    const fileName = `${fileId}.${ext}`;

    await writeFile(path.join(folder, fileName), response.data);
    return `![${replacerFileName(url)}](./${imgFolder}/${fileName})`;
  }
}

export function addLanguageToMarkdown(
  content: string,
  langId: string = "ts",
): string {
  const lines = content.split(/(\r?\n)/);
  let activeFenceLen = 0;

  for (let i = 0; i < lines.length; i += 2) {
    const line = lines[i];
    if (activeFenceLen === 0) {
      const openMatch = line.match(/^( {0,3})(`{3,})([^\r\n]*)$/);
      if (openMatch) {
        const [, indent, ticks, info] = openMatch;
        if (!info.includes("`")) {
          activeFenceLen = ticks.length;
          if (info.trim() === "") {
            lines[i] = `${indent}${ticks}${langId}`;
          }
        }
      }
    } else {
      const closeMatch = line.match(/^( {0,3})(`{3,})[ \t]*$/);
      if (closeMatch && closeMatch[2].length >= activeFenceLen) {
        activeFenceLen = 0;
      }
    }
  }

  return lines.join("");
}

export function addLanguageIdentity(filePath: string, langId: string = "ts") {
  if (!filePath) {
    console.error("请提供 Markdown 文件路径");

    process.exit(1);
  }
  const content = fs.readFileSync(filePath, "utf8");
  const processed = addLanguageToMarkdown(content, langId);

  fs.writeFileSync(filePath, processed, "utf8");
  console.log(`Processed: ${path.basename(filePath)}`);
}
