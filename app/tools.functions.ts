import { readFile, writeFile } from 'node:fs/promises';
const { exec } = require('child_process');
const util = require('util');

// Create a promise-returning version of exec
const execPromise = util.promisify(exec);

export async function readMyFile(path: string) {
    try {
        const data = await readFile(path, { encoding: 'utf8' });
        // process.stdout.write(data);
        // console.log(data)
        return data;
    } catch (error) {
        console.error('Error reading file:', error);
    }
}

export async function writeNewFile(filePath: string, content: string): Promise<void> {
    try {
        await writeFile(filePath, content);
        console.log('File written successfully.');
    } catch (err) {
        console.error('Error writing file:', err);
    }
}

export async function runCommand(command: string): Promise<any> {
    try {
        const { stdout, stderr } = await execPromise(command);

        if (stdout) {
            console.log('Running command ', command, stdout);
            return stdout;
        }

        if (stderr) {
            console.log('Running command ', stderr);
            return stderr;
        }

        return '';
    } catch (error: any) {
        console.error('Error running command ', error);
        return error?.message;
    }
}