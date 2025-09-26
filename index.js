const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;


//  CORS - SABHI REQUESTS ALLOW KARO
app.use(cors({
    origin: true, // Sabhi origins allow
    credentials: true
}));

//  PRE-FLIGHT REQUESTS HANDLE KARO
app.options('*', cors()); // Sabhi pre-flight requests allow karo

app.use(bodyParser.json());



const DATA_FILE = path.join(__dirname, 'todos.json');

//  Initialize data file
function initializeDataFile() {
    if (!fs.existsSync(DATA_FILE)) {
        const initialData = {
            todos: [],
            currentId: 1
        };
        fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
        console.log('📁 Created new todos.json file');
    }
}

// ✅ Read data from JSON file
function readData() {
    try {
        const data = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading data file:', error);
        return { todos: [], currentId: 1 };
    }
}

// ✅ Write data to JSON file
function writeData(data) {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error('Error writing data file:', error);
        return false;
    }
}

// ✅ Root route
app.get('/', (req, res) => {
    res.json({ 
        message: '🎉 Todo Backend is running with JSON File Storage!',
        status: 'active',
        storage: 'JSON File (todos.json)',
        endpoints: {
            'GET /': 'Server status',
            'GET /todos': 'Get all todos',
            'POST /todos': 'Create new todo', 
            'PUT /todos/:id': 'Update todo',
            'DELETE /todos/:id': 'Delete todo'
        }
    });
});

// ✅ Get all todos
app.get('/todos', (req, res) => {
    try {
        const data = readData();
        console.log('📥 GET /todos - Returning', data.todos.length, 'todos');
        
        res.json({
            success: true,
            count: data.todos.length,
            data: data.todos
        });
    } catch (error) {
        console.error('Error getting todos:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch todos' 
        });
    }
});

// ✅ Create new todo
app.post('/todos', (req, res) => {
    try {
        const { title, description } = req.body;
        
        console.log('📥 POST /todos - Received:', { title, description });
        
        if (!title || title.trim() === '') {
            return res.status(400).json({ 
                success: false,
                error: 'Title is required' 
            });
        }

        const data = readData();
        const newTodo = {
            id: data.currentId++,
            title: title.trim(),
            description: (description || '').trim(),
            completed: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        data.todos.push(newTodo);
        
        if (writeData(data)) {
            console.log('✅ New todo created - ID:', newTodo.id);
            res.status(201).json({
                success: true,
                message: 'Todo created successfully',
                data: newTodo
            });
        } else {
            throw new Error('Failed to save data');
        }
    } catch (error) {
        console.error('❌ Error creating todo:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to create todo' 
        });
    }
});

// ✅ Update todo
app.put('/todos/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const { title, description, completed } = req.body;

        console.log('📥 PUT /todos/' + id, req.body);

        const data = readData();
        const todoIndex = data.todos.findIndex(todo => todo.id === id);
        
        if (todoIndex === -1) {
            return res.status(404).json({ 
                success: false,
                error: 'Todo not found' 
            });
        }

        const updatedTodo = {
            ...data.todos[todoIndex],
            title: title || data.todos[todoIndex].title,
            description: description || data.todos[todoIndex].description,
            completed: completed !== undefined ? completed : data.todos[todoIndex].completed,
            updated_at: new Date().toISOString()
        };

        data.todos[todoIndex] = updatedTodo;
        
        if (writeData(data)) {
            console.log('✅ Todo updated - ID:', id);
            res.json({
                success: true,
                message: 'Todo updated successfully',
                data: updatedTodo
            });
        } else {
            throw new Error('Failed to save data');
        }
    } catch (error) {
        console.error('❌ Error updating todo:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to update todo' 
        });
    }
});

// ✅ Toggle todo completion
app.patch('/todos/:id/toggle', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        
        const data = readData();
        const todoIndex = data.todos.findIndex(todo => todo.id === id);
        
        if (todoIndex === -1) {
            return res.status(404).json({ 
                success: false,
                error: 'Todo not found' 
            });
        }

        data.todos[todoIndex].completed = !data.todos[todoIndex].completed;
        data.todos[todoIndex].updated_at = new Date().toISOString();
        
        if (writeData(data)) {
            res.json({
                success: true,
                message: 'Todo toggled successfully',
                data: data.todos[todoIndex]
            });
        } else {
            throw new Error('Failed to save data');
        }
    } catch (error) {
        res.status(500).json({ 
            success: false,
            error: 'Failed to toggle todo' 
        });
    }
});

// ✅ Delete todo
app.delete('/todos/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        console.log('📥 DELETE /todos/' + id);

        const data = readData();
        const initialLength = data.todos.length;
        data.todos = data.todos.filter(todo => todo.id !== id);
        
        if (data.todos.length === initialLength) {
            return res.status(404).json({ 
                success: false,
                error: 'Todo not found' 
            });
        }

        if (writeData(data)) {
            console.log('✅ Todo deleted - ID:', id);
            res.json({ 
                success: true,
                message: 'Todo deleted successfully',
                deletedId: id 
            });
        } else {
            throw new Error('Failed to save data');
        }
    } catch (error) {
        console.error('❌ Error deleting todo:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to delete todo' 
        });
    }
});

// ✅ Get todo by ID
app.get('/todos/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const data = readData();
        const todo = data.todos.find(t => t.id === id);
        
        if (!todo) {
            return res.status(404).json({ 
                success: false,
                error: 'Todo not found' 
            });
        }
        
        res.json({
            success: true,
            data: todo
        });
    } catch (error) {
        res.status(500).json({ 
            success: false,
            error: 'Server error' 
        });
    }
});

// ✅ Health check
app.get('/health', (req, res) => {
    try {
        const data = readData();
        res.status(200).json({
            success: true,
            status: 'OK',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            todosCount: data.todos.length,
            storage: 'JSON File',
            version: '1.0.0'
        });
    } catch (error) {
        res.status(500).json({ 
            success: false,
            error: 'Health check failed' 
        });
    }
});

// ✅ Clear all todos (for testing)
app.delete('/todos', (req, res) => {
    try {
        const data = readData();
        const count = data.todos.length;
        
        data.todos = [];
        data.currentId = 1;
        
        if (writeData(data)) {
            res.json({
                success: true,
                message: 'All todos cleared',
                deletedCount: count
            });
        } else {
            throw new Error('Failed to save data');
        }
    } catch (error) {
        res.status(500).json({ 
            success: false,
            error: 'Failed to clear todos' 
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log('='.repeat(60));
    console.log('🚀 TODO BACKEND WITH JSON STORAGE STARTED!');
    console.log('='.repeat(60));
    console.log(`✅ Server URL: http://localhost:${PORT}`);
    console.log(`✅ Data File: ${DATA_FILE}`);
    console.log(`✅ Health check: http://localhost:${PORT}/health`);
    console.log('='.repeat(60));
    console.log('📚 AVAILABLE ENDPOINTS:');
    console.log('  GET    /                    - Server status');
    console.log('  GET    /health              - Health check');
    console.log('  GET    /todos               - Get all todos');
    console.log('  POST   /todos               - Create new todo');
    console.log('  GET    /todos/:id           - Get todo by ID');
    console.log('  PUT    /todos/:id           - Update todo');
    console.log('  PATCH  /todos/:id/toggle    - Toggle completion');
    console.log('  DELETE /todos/:id           - Delete todo');
    console.log('  DELETE /todos               - Clear all todos');
    console.log('='.repeat(60));
    console.log('💾 DATA WILL BE SAVED IN: todos.json file');
    console.log('='.repeat(60));
    
    // Initialize data file
    initializeDataFile();
    
    // Load initial data
    const data = readData();
    console.log(`📊 Loaded ${data.todos.length} todos from file`);
});                

/// stored all todo app data in json 
