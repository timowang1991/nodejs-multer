const fs = require('fs');
const crypto = require('crypto');

const FILEPATH = '...';

async function upload(filepath, filename) {
    const CHUNK_SIZE = 1024 * 1024; // 1 MB
    const fileStats = await fs.promises.stat(FILEPATH);
    const totalChunks = Math.ceil(fileStats.size / CHUNK_SIZE);
    const guid = crypto.randomUUID();

    const file = await fs.promises.readFile(filepath);
    console.log(`fileStats.size ${fileStats.size} totalChunks ${totalChunks}`)
    for (let i = 0; i < totalChunks; i++) {
        const start = i * CHUNK_SIZE;
        const end = start + CHUNK_SIZE
        const chunk = file.subarray(start, end);
        const formData = new FormData();
        formData.append('filename', filename);
        formData.append('fileGuid', guid);
        formData.append('totalChunks', totalChunks);
        formData.append('chunkIndex', i);
        formData.append('chunk', new Blob([chunk]), 'chunk');

        const result = await fetch('http://localhost:3000/upload', {
            method: 'POST',
            body: formData,
        });

        console.log(`chunkIndex ${i} result ${await result.text()}`);
    }
}


upload(FILEPATH, 'myfile.mov').then(() => {
    console.log('uploaded');
})