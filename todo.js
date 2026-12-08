const fs = require('node:fs');
const path = require('node:path');

const DATA_FILE = path.join(__dirname, 'todos.json');

function loadData() {
  if (!fs.existsSync(DATA_FILE)) return { nextId: 1, items: [] };
  const raw = fs.readFileSync(DATA_FILE, 'utf8').trim();
  if (!raw) return { nextId: 1, items: [] };
  const parsed = JSON.parse(raw);
  if (Array.isArray(parsed)) {
    const maxId = parsed.reduce((m, t) => Math.max(m, t.id), 0);
    return { nextId: maxId + 1, items: parsed };
  }
  return { nextId: parsed.nextId || 1, items: parsed.items || [] };
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

function isValidDateStr(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

const [, , cmd, ...args] = process.argv;

if (cmd === 'add') {
  let title = null;
  let due = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--due') {
      if (i + 1 >= args.length || !isValidDateStr(args[i + 1])) {
        fail('Hạn phải là ngày có thật dạng YYYY-MM-DD.');
      }
      due = args[i + 1];
      i++;
    } else if (title === null) {
      title = args[i];
    } else {
      fail('Tham số không hợp lệ.');
    }
  }
  if (typeof title !== 'string' || title.trim().length === 0) {
    fail('Tên việc không được rỗng.');
  }
  const cleanTitle = title.trim();
  const data = loadData();
  const newTodo = { id: data.nextId, title: cleanTitle, done: false };
  if (due !== null) newTodo.due = due;
  data.nextId += 1;
  data.items.push(newTodo);
  saveData(data);
  console.log(`Đã thêm #${newTodo.id}: ${newTodo.title}`);
} else if (cmd === 'list') {
  const todos = loadData().items.slice().sort((a, b) => a.id - b.id);
  if (todos.length === 0) {
    console.log('Chưa có việc nào.');
  } else {
    for (const t of todos) {
      const mark = t.done ? 'x' : ' ';
      const dueSuffix = t.due ? ` (hạn ${t.due})` : '';
      console.log(`#${t.id} [${mark}] ${t.title}${dueSuffix}`);
    }
  }
} else if (cmd === 'done') {
  const id = Number(args[0]);
  if (!Number.isInteger(id) || id <= 0) {
    fail('Số việc không hợp lệ.');
  }
  const data = loadData();
  const task = data.items.find(t => t.id === id);
  if (!task) {
    fail(`Không tìm thấy việc #${id}.`);
  }
  task.done = true;
  saveData(data);
  console.log(`Đã xong #${task.id}: ${task.title}`);
} else if (cmd === 'rename') {
  const id = Number(args[0]);
  if (!Number.isInteger(id) || id <= 0) {
    fail('Số việc không hợp lệ.');
  }
  const newTitle = args[1];
  if (typeof newTitle !== 'string' || newTitle.trim().length === 0) {
    fail('Tên việc mới không được rỗng.');
  }
  const data = loadData();
  const task = data.items.find(t => t.id === id);
  if (!task) {
    fail(`Không tìm thấy việc #${id}.`);
  }
  task.title = newTitle.trim();
  saveData(data);
  console.log(`Đã đổi tên #${task.id}: ${task.title}`);
} else if (cmd === 'delete') {
  const id = Number(args[0]);
  if (!Number.isInteger(id) || id <= 0) {
    fail('Số việc không hợp lệ.');
  }
  const data = loadData();
  const idx = data.items.findIndex(t => t.id === id);
  if (idx === -1) {
    fail(`Không tìm thấy việc #${id}.`);
  }
  const [removed] = data.items.splice(idx, 1);
  saveData(data);
  console.log(`Đã xóa #${removed.id}: ${removed.title}`);
} else {
  fail('Lệnh không hợp lệ. Dùng: add, list, done, rename, delete.');
}
