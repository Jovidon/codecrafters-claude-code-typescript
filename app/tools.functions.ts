import { readFile, writeFile } from 'node:fs/promises';
const { exec } = require('child_process');
const util = require('util');

// Create a promise-returning version of exec
const execPromise = util.promisify(exec);

export class Tools {
   static async readFile(path: string) {
     try {
       return await readFile(path, { encoding: 'utf8' });
     } catch (error) {
        console.error('Error reading file:', error);
     }
    }

    static async writeNewFile(filePath: string, content: string): Promise<void> {
       try {
         await writeFile(filePath, content);
       } catch (err) {
         console.error('Error writing file:', err);
       }
    }

    static async  runCommand(command: string): Promise<any> {
        try {
          const { stdout, stderr } = await execPromise(command);
          if (stdout) return stdout;
          if (stderr) return stderr;
          return '';
        } catch (error: any) {
          return error?.message;
        }
    }

}
