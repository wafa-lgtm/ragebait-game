# VS Code: Sabotage Edition

A comedy browser game. You get a few simple tasks in a fake code editor, and the editor does its best to stop you.

**[Play it](https://wafa-lgtm.github.io/ragebait-game/)**

![The fake editor with its task list and chaos meter](docs/screenshots/gameplay.png)

## How to play

Finish the tasks on the left, such as opening a file or running the project, before the chaos bar fills up. Buttons run away, files move, and some errors are fake. There are two difficulties with three levels each.

## Technologies and structure

HTML, CSS and JavaScript, with no framework. The commit history shows that the project began in React and was rewritten in plain JavaScript.

- `script.js` keeps tasks, chaos speed and button behaviour in tables for each level, so difficulty can be changed without touching the logic.
- A scheduler starts random sabotage events, such as shaking, a fake restart or swapped buttons.
- `assets/` holds the sound and the win and lose videos.

## Run it locally

Download the repository and open `index.html`. There is nothing to install.

## Known limitations

- It is designed for a computer with a mouse.
- It contains sudden sounds, shaking and flickering effects.
- Progress is not saved, and there are no automated tests.
