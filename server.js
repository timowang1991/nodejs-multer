const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const { fileGuid, chunkIndex } = req.body;
        const chunkDir = path.join(__dirname, 'uploads', 'tmp', `${fileGuid}`);
        // console.log('====== chunkDir', chunkDir);
        fs.mkdir(chunkDir, { recursive: true }, () => {
            cb(null, chunkDir);
        });
    },
    filename: (req, file, cb) => {
        const { fileGuid, chunkIndex } = req.body;
        const chunkFilename = `${fileGuid}-${chunkIndex}`;
        // console.log('====== chunkFilename', chunkFilename);
        cb(null, chunkFilename);
    }
});

const upload = multer({
    storage,
    limits: {
        // fieldSize: 2 * 1024 * 1024,
        // fileSize: 2 * 1024 * 1024,
    }
});

async function mergeChunks(fileGuid, filename) {
    const chunkDir = path.join(__dirname, 'uploads', 'tmp', `${fileGuid}`);
    const chunkFilenames = (await fs.promises.readdir(chunkDir))
        .filter((file) => file.startsWith(`${fileGuid}`))
        .sort((a, b) => {
            return +a.replace(`${fileGuid}-`, '') - +b.replace(`${fileGuid}-`, '')
        });

    const outputDir = path.join(__dirname, 'uploads', filename);
    const destStream = fs.createWriteStream(outputDir);
    for (let i = 0; i < chunkFilenames.length; i++) {
        const chunkFilePath = path.join(chunkDir, chunkFilenames[i]);
        const srcStream = fs.createReadStream(chunkFilePath);
        
        await new Promise((resolve, reject) => {
            srcStream.pipe(destStream, { end: false });
            srcStream.on('end', resolve);
            srcStream.on('error', reject);
        });
    }
    await new Promise((resolve, reject) => {
        destStream.close((err) => {
            if (err) {
                return reject(err);
            }
            console.log('completed');
            resolve();
        });
    });
}

/**
 * post body {
 *      totalChunks: number,
 *      filename: string,
 *      fileGuid: string,
 *      chunkIndex: number
 * }
 */
app.post('/upload', upload.single('chunk'), async (req, res) => {
    // Add logging to see what Multer received
    console.log('Got body:', req.body);
    console.log('Got file:', req.file);

    const { totalChunks, filename, fileGuid } = req.body;

    const chunkDir = path.join(__dirname, 'uploads', 'tmp', fileGuid);
    const chunkFiles = (await fs.promises.readdir(chunkDir))
        .filter(file => file.startsWith(`${fileGuid}`));
    
    console.log('======== upload chunkDir', chunkDir, 'chunkFiles', chunkFiles)

    if (chunkFiles.length !== +totalChunks) {
        return res.send({ message: 'Chunk uploaded successfully' });
    }

    try {
        await mergeChunks(fileGuid, filename);
    } catch (error) {
        console.error('mergeChunks error', error);
        return res.status(500).json({ message: 'something went wrong' })
    }
    res.status(201).send({ message: 'File uploaded successfully' })
});

app.listen(3000, () => {
    console.log('server running on 3000');
});
