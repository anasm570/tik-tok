const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(__dirname));

// ------------------- ملفات التخزين -------------------
const HISTORY_FILE = path.join(__dirname, 'history.json');
const FAVORITES_FILE = path.join(__dirname, 'favorites.json');

// بيانات أولية للفيديوهات الشهيرة (أكثر من 20 رابط)
const FAMOUS_VIDEOS = [
    { id: 1, url: 'https://www.tiktok.com/@tiktok/video/7121301006080511262', title: '🎵 TikTok Official' },
    { id: 2, url: 'https://www.tiktok.com/@zendaya/video/7109957793799146757', title: '⭐ Zendaya' },
    { id: 3, url: 'https://www.tiktok.com/@therock/video/6897841150244171013', title: '🎬 The Rock' },
    { id: 4, url: 'https://www.tiktok.com/@bellapoarch/video/6948442523785424134', title: '💃 Bella Poarch' },
    { id: 5, url: 'https://www.tiktok.com/@charlidamelio/video/6881371280132041989', title: '✨ Charli D\'Amelio' },
    { id: 6, url: 'https://www.tiktok.com/@lizzza/video/7080080629544684806', title: '🎤 Lizzo' },
    { id: 7, url: 'https://www.tiktok.com/@daviddobrik/video/7032369511147244826', title: '😂 David Dobrik' },
    { id: 8, url: 'https://www.tiktok.com/@khabylame/video/6916885671021915398', title: '🎶 Khaby Lame' },
    { id: 9, url: 'https://www.tiktok.com/@willsmith/video/6945392473145437446', title: '🎭 Will Smith' },
    { id: 10, url: 'https://www.tiktok.com/@jasonderulo/video/6959586493910985989', title: '🎧 Jason Derulo' },
    { id: 11, url: 'https://www.tiktok.com/@spencerx/video/6891512398166322438', title: '🎤 Spencer X' },
    { id: 12, url: 'https://www.tiktok.com/@zachking/video/6934505609164680453', title: '✨ Zach King' },
    { id: 13, url: 'https://www.tiktok.com/@lopunney/video/7064931952762506502', title: '😺 Lopunney' },
    { id: 14, url: 'https://www.tiktok.com/@jamescharles/video/6953052943235378438', title: '💄 James Charles' },
    { id: 15, url: 'https://www.tiktok.com/@addisonre/video/6882806000638364933', title: '💃 Addison Rae' },
    { id: 16, url: 'https://www.tiktok.com/@justinbieber/video/6945462123056573701', title: '🎤 Justin Bieber' },
    { id: 17, url: 'https://www.tiktok.com/@selenagomez/video/6945462123056573702', title: '🎵 Selena Gomez' },
    { id: 18, url: 'https://www.tiktok.com/@arianagrande/video/6945462123056573703', title: '🎶 Ariana Grande' },
    { id: 19, url: 'https://www.tiktok.com/@duolingo/video/7015368142883720453', title: '🦉 Duolingo' },
    { id: 20, url: 'https://www.tiktok.com/@netflix/video/7032369511147244827', title: '📺 Netflix' }
];

// تهيئة ملفات التخزين إذا لم تكن موجودة
function initStorage() {
    if (!fs.existsSync(HISTORY_FILE)) fs.writeFileSync(HISTORY_FILE, JSON.stringify([]));
    if (!fs.existsSync(FAVORITES_FILE)) fs.writeFileSync(FAVORITES_FILE, JSON.stringify([]));
}
initStorage();

// قراءة البيانات
function readHistory() {
    return JSON.parse(fs.readFileSync(HISTORY_FILE));
}
function saveHistory(history) {
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
}
function readFavorites() {
    return JSON.parse(fs.readFileSync(FAVORITES_FILE));
}
function saveFavorites(fav) {
    fs.writeFileSync(FAVORITES_FILE, JSON.stringify(fav, null, 2));
}

// استخراج معرف الفيديو من الرابط
function extractVideoId(url) {
    let match = url.match(/video\/(\d+)/);
    if (match) return match[1];
    match = url.match(/(\d{15,})/);
    return match ? match[1] : null;
}

// جلب معلومات الفيديو من oEmbed
async function getVideoInfo(url) {
    try {
        const oembedUrl = `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`;
        const response = await fetch(oembedUrl);
        if (!response.ok) return null;
        const data = await response.json();
        return {
            videoId: extractVideoId(url),
            embedHtml: data.html,
            title: data.title || 'فيديو تيك توك',
            author: data.author_name || 'مستخدم'
        };
    } catch (err) {
        console.error(err);
        return null;
    }
}

// ------------------- واجهات API -------------------
app.get('/api/famous', (req, res) => {
    res.json(FAMOUS_VIDEOS);
});

app.get('/api/history', (req, res) => {
    res.json(readHistory());
});

app.get('/api/favorites', (req, res) => {
    res.json(readFavorites());
});

app.post('/api/history', (req, res) => {
    const { videoId, url, title, author } = req.body;
    if (!videoId) return res.status(400).json({ error: 'videoId مطلوب' });
    let history = readHistory();
    // إزالة أي فيديو مكرر
    history = history.filter(v => v.videoId !== videoId);
    history.unshift({ videoId, url, title, author, date: new Date() });
    if (history.length > 50) history.pop();
    saveHistory(history);
    res.json({ success: true });
});

app.post('/api/favorite', (req, res) => {
    const { videoId, url, title, author } = req.body;
    let fav = readFavorites();
    const exists = fav.some(f => f.videoId === videoId);
    if (!exists) {
        fav.push({ videoId, url, title, author, date: new Date() });
        saveFavorites(fav);
    }
    res.json({ success: true, favorites: fav });
});

app.post('/api/unfavorite', (req, res) => {
    const { videoId } = req.body;
    let fav = readFavorites();
    fav = fav.filter(f => f.videoId !== videoId);
    saveFavorites(fav);
    res.json({ success: true });
});

app.post('/api/clear-history', (req, res) => {
    saveHistory([]);
    res.json({ success: true });
});

app.post('/api/video-info', async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'الرابط مطلوب' });
    const info = await getVideoInfo(url);
    if (!info) return res.status(400).json({ error: 'رابط غير صالح أو الفيديو غير موجود' });
    res.json(info);
});

// ------------------- صفحة البداية -------------------
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`✅ TikTok Viewer يعمل على http://localhost:${PORT}`);
});