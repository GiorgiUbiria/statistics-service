import { readFile } from 'node:fs/promises';

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const ANSI_ESCAPE_REGEX = /\u001b\[[0-9;]*m/g;
const PASSENGER_PREFIX_REGEX = /^App \d+ output:\s*/;

@Injectable()
export class LogsService {
  constructor(private readonly config: ConfigService) {}

  async readLog(filePath: string | undefined, maxLines = 200) {
    const resolvedPath = this.resolvePath(filePath);

    let content: string;
    try {
      content = await readFile(resolvedPath, 'utf8');
    } catch (err) {
      const error = err as NodeJS.ErrnoException;
      if (error.code === 'ENOENT') {
        throw new NotFoundException(`Log file not found at ${resolvedPath}`);
      }
      throw error;
    }

    const cleanedLines = content
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0)
      .map((line) => this.cleanLine(line));

    const lines = maxLines > 0 ? cleanedLines.slice(-maxLines) : cleanedLines;

    return { path: resolvedPath, lines };
  }

  private resolvePath(filePath?: string) {
    const configuredPath = this.config.get<string>('LOG_FILE_PATH');
    const targetPath = filePath ?? configuredPath;

    if (typeof targetPath !== 'string') {
      throw new BadRequestException('Log file path is required');
    }

    const safePath = targetPath
      .replace(/^[\u200B-\u200D\uFEFF]/, '')
      .normalize('NFC')
      .trim();

    if (!safePath.endsWith('.log')) {
      throw new BadRequestException('Only .log files can be read');
    }

    return safePath;
  }

  private cleanLine(line: string) {
    return line.replace(ANSI_ESCAPE_REGEX, '').replace(PASSENGER_PREFIX_REGEX, '').trimEnd();
  }
}
