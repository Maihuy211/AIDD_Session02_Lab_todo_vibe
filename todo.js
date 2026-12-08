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

const [, , cmd, ...args] = process.argv;

if (cmd === 'add') {
  const title = args[0];
  if (typeof title !== 'string' || title.trim().length === 0) {
    fail('Tên việc không được rỗng.');
  }
  const cleanTitle = title.trim();
  const todos = loadTodos();
  const maxId = todos.reduce((m, t) => Math.max(m, t.id), 0);
  const newTodo = { id: maxId + 1, title: cleanTitle, done: false };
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
      console.log(`#${t.id} [${mark}] ${t.title}`);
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
