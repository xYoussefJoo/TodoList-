# React Project Manager - Developer Guide

Welcome to the **React Project Manager**! This document provides a step-by-step architectural outline and code guide for building this application. Since you are building it yourself, this guide details how components, state, refs, and portals fit together using modern React 19 features.

---

## 🏗️ Application Architecture

The application has a single-page style where components swap dynamically based on state. 

```mermaid
graph TD
    App[App.jsx] --> Sidebar[ProjectsSidebar.jsx]
    App --> MainContent{State-Driven Content}
    MainContent -->|selectedProjectId === undefined| NoProject[NoProjectSelected.jsx]
    MainContent -->|selectedProjectId === null| NewProject[NewProject.jsx]
    MainContent -->|selectedProjectId === id| SelectedProject[SelectedProject.jsx]
    
    NewProject --> Input[Input.jsx]
    NewProject --> Button[Button.jsx]
    NewProject --> Modal[Modal.jsx]
    
    SelectedProject --> Tasks[Tasks.jsx]
    Tasks --> NewTask[NewTask.jsx]
```

### 🗄️ State Schema in `App.jsx`
All core data is managed inside the top-level [App.jsx](file:///D:/New_Desktop/01-starting-project/01-starting-project/src/App.jsx) component using a unified state object:

```javascript
const [projectsState, setProjectsState] = useState({
  selectedProjectId: undefined, // undefined = home, null = adding new, ID = showing project
  projects: [],                 // array of project objects: { id, title, description, dueDate }
  tasks: []                     // array of tasks: { id, projectId, text }
});
```

---

## 📂 Component Directory Structure

You will be building and organizing components under `src/components/`. Here are the recommended files to create:

1. **Reusables**:
   - [Input.jsx](file:///D:/New_Desktop/01-starting-project/01-starting-project/src/components/Input.jsx) - Custom text input & textarea with shared styles.
   - [Button.jsx](file:///D:/New_Desktop/01-starting-project/01-starting-project/src/components/Button.jsx) - Sleek stone-colored Tailwind button.
   - [Modal.jsx](file:///D:/New_Desktop/01-starting-project/01-starting-project/src/components/Modal.jsx) - React Portal-based Dialog Modal for error dialogs.
2. **Views**:
   - [ProjectsSidebar.jsx](file:///D:/New_Desktop/01-starting-project/01-starting-project/src/components/ProjectsSidebar.jsx) - Sidebar for adding and listing projects.
   - [NoProjectSelected.jsx](file:///D:/New_Desktop/01-starting-project/01-starting-project/src/components/NoProjectSelected.jsx) - Landing screen when no project is loaded.
   - [NewProject.jsx](file:///D:/New_Desktop/01-starting-project/01-starting-project/src/components/NewProject.jsx) - Form for creating a new project.
   - [SelectedProject.jsx](file:///D:/New_Desktop/01-starting-project/01-starting-project/src/components/SelectedProject.jsx) - Details view for a selected project, including its tasks.
   - [Tasks.jsx](file:///D:/New_Desktop/01-starting-project/01-starting-project/src/components/Tasks.jsx) & [NewTask.jsx](file:///D:/New_Desktop/01-starting-project/01-starting-project/src/components/NewTask.jsx) - Sub-components for task tracking.

---

## 🛠️ Step-by-Step Implementation Guide

### Step 1: Design Reusable UI Elements

To ensure design consistency, create your foundational custom buttons and inputs first.

#### 1. Reusable Button: `src/components/Button.jsx`
```jsx
export default function Button({ children, ...props }) {
  return (
    <button
      className="px-4 py-2 text-xs md:text-base rounded-md bg-stone-700 text-stone-200 hover:bg-stone-600 hover:text-stone-100 transition-colors"
      {...props}
    >
      {children}
    </button>
  );
}
```

#### 2. Flexible Input (Input & Textarea): `src/components/Input.jsx`
> [!NOTE]
> Since this project uses **React 19**, functional components automatically receive `ref` as a standard prop. You no longer need the legacy `forwardRef` wrapper!

```jsx
export default function Input({ label, textarea, ref, ...props }) {
  const classes =
    'w-full p-1 border-b-2 rounded-sm border-stone-300 bg-stone-200 text-stone-600 focus:outline-none focus:border-stone-600';

  return (
    <p className="flex flex-col gap-1 my-4">
      <label className="text-sm font-bold uppercase text-stone-500">
        {label}
      </label>
      {textarea ? (
        <textarea ref={ref} className={classes} {...props} />
      ) : (
        <input ref={ref} className={classes} {...props} />
      )}
    </p>
  );
}
```

---

### Step 2: Implement the Portal Modal (`src/components/Modal.jsx`)

We will use a standard HTML `<dialog>` element rendered via React Portal in `<div id="modal-root">` (defined in [index.html](file:///D:/New_Desktop/01-starting-project/01-starting-project/index.html#L10)).

We will utilize `useImperativeHandle` to let parent components easily invoke the modal without maintaining modal-visibility state locally.

```jsx
import { createPortal } from 'react-dom';
import { useImperativeHandle, useRef } from 'react';
import Button from './Button';

export default function Modal({ children, buttonCaption, ref }) {
  const dialog = useRef();

  useImperativeHandle(ref, () => {
    return {
      open() {
        dialog.current.showModal();
      }
    };
  });

  return createPortal(
    <dialog
      ref={dialog}
      className="backdrop:bg-stone-900/90 p-6 rounded-md shadow-md min-w-[20rem] animate-fade-in"
    >
      {children}
      <form method="dialog" className="mt-4 text-right">
        <Button>{buttonCaption}</Button>
      </form>
    </dialog>,
    document.getElementById('modal-root')
  );
}
```

---

### Step 3: Landing view when idle (`src/components/NoProjectSelected.jsx`)

When the application loads or when no project is active, display a placeholder prompting the user to create a project.

```jsx
import noProjectImg from '../assets/no-projects.png';
import Button from './Button';

export default function NoProjectSelected({ onStartAddProject }) {
  return (
    <div className="mt-24 text-center w-2/3">
      <img
        src={noProjectImg}
        alt="An empty task list"
        className="w-16 h-16 object-contain mx-auto"
      />
      <h2 className="text-xl font-bold text-stone-500 my-4">
        No Project Selected
      </h2>
      <p className="text-stone-400 mb-8">
        Select a project or get started with a new one
      </p>
      <p className="mt-8">
        <Button onClick={onStartAddProject}>Create new project</Button>
      </p>
    </div>
  );
}
```

---

### Step 4: The Navigation Sidebar (`src/components/ProjectsSidebar.jsx`)

Create a sidebar that maps the projects and dynamically updates styling for the active project.

```jsx
import Button from './Button';

export default function ProjectsSidebar({
  onStartAddProject,
  projects,
  onSelectProject,
  selectedProjectId
}) {
  return (
    <aside className="w-1/3 px-8 py-16 bg-stone-900 text-stone-50 md:w-72 rounded-r-xl">
      <h2 className="mb-8 font-bold uppercase md:text-xl text-stone-200">
        Your Projects
      </h2>
      <div>
        <Button onClick={onStartAddProject}>+ Add Project</Button>
      </div>
      <ul className="mt-8">
        {projects.map((project) => {
          let cssClasses =
            'w-full text-left px-2 py-1 rounded-sm my-1 hover:text-stone-200 hover:bg-stone-800 transition-colors';

          if (project.id === selectedProjectId) {
            cssClasses += ' bg-stone-800 text-stone-200';
          } else {
            cssClasses += ' text-stone-400';
          }

          return (
            <li key={project.id}>
              <button
                onClick={() => onSelectProject(project.id)}
                className={cssClasses}
              >
                {project.title}
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
```

---

### Step 5: Creating Projects using Refs (`src/components/NewProject.jsx`)

> [!TIP]
> In this form, we use **Refs** to fetch input values upon submission. This keeps the inputs uncontrolled, preventing unnecessary component re-renders for every keystroke.

```jsx
import { useRef } from 'react';
import Input from './Input';
import Modal from './Modal';

export default function NewProject({ onAdd, onCancel }) {
  const modal = useRef();

  const title = useRef();
  const description = useRef();
  const dueDate = useRef();

  function handleSave() {
    const enteredTitle = title.current.value.trim();
    const enteredDescription = description.current.value.trim();
    const enteredDueDate = dueDate.current.value.trim();

    // Validation
    if (
      enteredTitle === '' ||
      enteredDescription === '' ||
      enteredDueDate === ''
    ) {
      modal.current.open();
      return;
    }

    onAdd({
      title: enteredTitle,
      description: enteredDescription,
      dueDate: enteredDueDate
    });
  }

  return (
    <>
      <Modal ref={modal} buttonCaption="Close">
        <h2 className="text-xl font-bold text-stone-700 my-4">Invalid Input</h2>
        <p className="text-stone-600 mb-4">
          Oops... looks like you forgot to enter a value.
        </p>
        <p className="text-stone-600 mb-4">
          Please make sure you provide a valid value for every input field.
        </p>
      </Modal>
      <div className="w-[35rem] mt-16">
        <menu className="flex items-center justify-end gap-4 my-4">
          <li>
            <button
              onClick={onCancel}
              className="text-stone-800 hover:text-stone-950"
            >
              Cancel
            </button>
          </li>
          <li>
            <button
              onClick={handleSave}
              className="px-6 py-2 rounded-md bg-stone-800 text-stone-50 hover:bg-stone-950"
            >
              Save
            </button>
          </li>
        </menu>
        <div>
          <Input type="text" ref={title} label="Title" />
          <Input ref={description} label="Description" textarea />
          <Input type="date" ref={dueDate} label="Due Date" />
        </div>
      </div>
    </>
  );
}
```

---

### Step 6: View Project & Task Details (`src/components/SelectedProject.jsx`)

Display details for the active project alongside its specific tasks.

```jsx
import Tasks from './Tasks';

export default function SelectedProject({
  project,
  onDelete,
  onAddTask,
  onDeleteTask,
  tasks
}) {
  const formattedDate = new Date(project.dueDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  return (
    <div className="w-[35rem] mt-16">
      <header className="pb-4 mb-4 border-b-2 border-stone-300">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-stone-600 mb-2">
            {project.title}
          </h1>
          <button
            onClick={onDelete}
            className="text-stone-600 hover:text-stone-950"
          >
            Delete
          </button>
        </div>
        <p className="mb-4 text-stone-400">{formattedDate}</p>
        <p className="text-stone-600 whitespace-pre-wrap">
          {project.description}
        </p>
      </header>
      <Tasks onAdd={onAddTask} onDelete={onDeleteTask} tasks={tasks} />
    </div>
  );
}
```

---

### Step 7: Adding and Listing Tasks

#### 1. Task Container (`src/components/Tasks.jsx`)
```jsx
import NewTask from './NewTask';

export default function Tasks({ tasks, onAdd, onDelete }) {
  return (
    <section>
      <h2 className="text-2xl font-bold text-stone-700 mb-4">Tasks</h2>
      <NewTask onAdd={onAdd} />
      {tasks.length === 0 && (
        <p className="text-stone-800 my-4">
          This project does not have any tasks yet.
        </p>
      )}
      {tasks.length > 0 && (
        <ul className="p-4 mt-8 rounded-md bg-stone-100">
          {tasks.map((task) => (
            <li key={task.id} className="flex justify-between my-4">
              <span>{task.text}</span>
              <button
                onClick={() => onDelete(task.id)}
                className="text-stone-700 hover:text-red-500"
              >
                Clear
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
```

#### 2. Task Input Creator (`src/components/NewTask.jsx`)
```jsx
import { useState } from 'react';

export default function NewTask({ onAdd }) {
  const [enteredTask, setEnteredTask] = useState('');

  function handleChange(event) {
    setEnteredTask(event.target.value);
  }

  function handleClick() {
    if (enteredTask.trim() === '') {
      return;
    }
    onAdd(enteredTask);
    setEnteredTask('');
  }

  return (
    <div className="flex items-center gap-4">
      <input
        type="text"
        className="w-64 px-2 py-1 rounded-sm bg-stone-200"
        onChange={handleChange}
        value={enteredTask}
      />
      <button
        onClick={handleClick}
        className="text-stone-700 hover:text-stone-950"
      >
        Add Task
      </button>
    </div>
  );
}
```

---

### Step 8: Wire up the Main state (`src/App.jsx`)

Integrate all the pieces in `App.jsx`, matching states and dispatching handlers:

```jsx
import { useState } from 'react';
import ProjectsSidebar from './components/ProjectsSidebar';
import NewProject from './components/NewProject';
import NoProjectSelected from './components/NoProjectSelected';
import SelectedProject from './components/SelectedProject';

function App() {
  const [projectsState, setProjectsState] = useState({
    selectedProjectId: undefined,
    projects: [],
    tasks: []
  });

  function handleAddTask(text) {
    setProjectsState((prevState) => {
      const taskId = Math.random();
      const newTask = {
        text: text,
        projectId: prevState.selectedProjectId,
        id: taskId
      };

      return {
        ...prevState,
        tasks: [newTask, ...prevState.tasks]
      };
    });
  }

  function handleDeleteTask(id) {
    setProjectsState((prevState) => {
      return {
        ...prevState,
        tasks: prevState.tasks.filter((task) => task.id !== id)
      };
    });
  }

  function handleSelectProject(id) {
    setProjectsState((prevState) => {
      return {
        ...prevState,
        selectedProjectId: id
      };
    });
  }

  function handleStartAddProject() {
    setProjectsState((prevState) => {
      return {
        ...prevState,
        selectedProjectId: null
      };
    });
  }

  function handleCancelAddProject() {
    setProjectsState((prevState) => {
      return {
        ...prevState,
        selectedProjectId: undefined
      };
    });
  }

  function handleAddProject(projectData) {
    setProjectsState((prevState) => {
      const projectId = Math.random();
      const newProject = {
        ...projectData,
        id: projectId
      };

      return {
        ...prevState,
        selectedProjectId: undefined,
        projects: [...prevState.projects, newProject]
      };
    });
  }

  function handleDeleteProject() {
    setProjectsState((prevState) => {
      return {
        ...prevState,
        selectedProjectId: undefined,
        projects: prevState.projects.filter(
          (project) => project.id !== prevState.selectedProjectId
        )
      };
    });
  }

  const selectedProject = projectsState.projects.find(
    (project) => project.id === projectsState.selectedProjectId
  );

  let content = (
    <SelectedProject
      project={selectedProject}
      onDelete={handleDeleteProject}
      onAddTask={handleAddTask}
      onDeleteTask={handleDeleteTask}
      tasks={projectsState.tasks.filter(
        (task) => task.projectId === projectsState.selectedProjectId
      )}
    />
  );

  if (projectsState.selectedProjectId === null) {
    content = (
      <NewProject onAdd={handleAddProject} onCancel={handleCancelAddProject} />
    );
  } else if (projectsState.selectedProjectId === undefined) {
    content = <NoProjectSelected onStartAddProject={handleStartAddProject} />;
  }

  return (
    <main className="h-screen my-8 flex gap-8">
      <ProjectsSidebar
        onStartAddProject={handleStartAddProject}
        projects={projectsState.projects}
        onSelectProject={handleSelectProject}
        selectedProjectId={projectsState.selectedProjectId}
      />
      {content}
    </main>
  );
}

export default App;
```

---

## 💡 Concepts Highlighted in this Build

### 1. State Lifting
The list of projects is shared by the `ProjectsSidebar` (to render list items) and the `NewProject`/`SelectedProject` views. By lifting state to `App.jsx`, we maintain a single source of truth and pass state updates via callbacks.

### 2. Standard Refs in React 19
Functional components no longer require wrapping in `forwardRef` to receive refs! You can pass a `ref` prop directly down:
```jsx
// No forwardRef needed!
export default function Input({ label, ref, ...props }) {
  return <input ref={ref} {...props} />;
}
```

### 3. Imperative API using `useImperativeHandle`
The `Modal` component encapsulates the HTML dialog showing logic. Rather than tracking modal status through global state, the parent accesses the dialog imperatively via a ref:
```javascript
modalRef.current.open();
```

### 4. Portals for DOM Isolation
The `Modal` uses `createPortal` to render the `<dialog>` container directly as a child of the `<body>` (at `#modal-root`). This decouples the modal's DOM positioning from its parent components, avoiding CSS clipping or `z-index` layering bugs.
