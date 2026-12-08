const fs = require('node:fs');
const path = require('node:path');

const DATA_FILE = path.join(__dirname, 'todos.json');

function loadTodos() {
  if (!fs.existsSync(DATA_FILE)) return [];
  const raw = fs.readFileSync(DATA_FILE, 'utf8').trim();
  if (!raw) return [];
  return JSON.parse(raw);
}

function saveTodos(todos) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(todos, null, 2), 'utf8');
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
  const todos = loadTodos();
  const maxId = todos.reduce((m, t) => Math.max(m, t.id), 0);
  const newTodo = { id: maxId + 1, title: cleanTitle, done: false };
  if (due !== null) newTodo.due = due;
  todos.push(newTodo);
  saveTodos(todos);
  console.log(`Đã thêm #${newTodo.id}: ${newTodo.title}`);
} else if (cmd === 'list') {
  const todos = loadTodos().slice().sort((a, b) => a.id - b.id);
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
  const todos = loadTodos();
  const task = todos.find(t => t.id === id);
  if (!task) {
    fail(`Không tìm thấy việc #${id}.`);
  }
  task.done = true;
  saveTodos(todos);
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
  const todos = loadTodos();
  const task = todos.find(t => t.id === id);
  if (!task) {
    fail(`Không tìm thấy việc #${id}.`);
  }
  task.title = newTitle.trim();
  saveTodos(todos);
  console.log(`Đã đổi tên #${task.id}: ${task.title}`);
} else {
  fail('Lệnh không hợp lệ. Dùng: add, list, done, rename.');
}
