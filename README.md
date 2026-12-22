# Cookie Bakery

A cozy cookie-baking focus timer for Windows that sits along the bottom of your screen. Each bake has two focus sessions: the dough rests in the fridge, then the cookie bakes in the oven. Stop early and the bake fails. Finish, and you decorate your cookie and put it on your shelf with a note about what you got done.

## Install it (for players)

1. Download `Cookie-Bakery-Setup-1.1.0.exe` from the Releases page.
2. Double-click it and follow the steps.
3. If Windows says "Windows protected your PC", click **More info**, then **Run anyway**. This appears because the app isn't signed by a company.

Prefer no installer? Download `Cookie-Bakery-Portable-1.1.0.exe` and run it directly.

## Run it from the code (for developers)

You need [Node.js](https://nodejs.org) (the LTS version).

```
npm install
npm start
```

## Build the installer

```
npm run dist
```

The `dist` folder then holds:

| File | What it is |
| --- | --- |
| `Cookie-Bakery-Setup-1.1.0.exe` | Installer with desktop and Start menu shortcuts |
| `Cookie-Bakery-Portable-1.1.0.exe` | Single file that runs without installing |

## How to play

1. Write your task, pick a cookie, and choose the fridge and oven times.
2. Drag the five ingredients into the bowl, then hold the mouse and swirl to mix.
3. Drag the bowl into the fridge. Focus session 1 starts.
4. When the alarm rings, open the fridge, click the dough three times, and slide the tray into the oven. Focus session 2 starts.
5. When the alarm rings, click the oven. The topping cabinet slides up.
6. Click a jar and click the cookie to sprinkle, or click a bottle and draw your drizzle. Press Done and write what you got done.
7. Later, open the shelf, pick a cookie and press **Eat**. Bite it until it's gone, then write how you feel today. It moves to the **Eaten** tab with your mood.

Pressing Stop during a focus session fails the bake. Closing the app does not: the timer keeps going and picks up when you reopen it.

## To-do list

Click **To-do** on the oven to slide the list up the right side of the screen.

- Type a task and press Enter to add it.
- Click the circle beside a task, or swipe or scribble across it, to cross it out.
- Click the circle again, or double-click the task, to bring it back.
- Hover a task and click 🍪 to send it to the bakery as your next task.

## Buttons

| Button | What it does |
| --- | --- |
| ☰ | Shelf of your cookies, plus the ones you've eaten (locked during focus) |
| ⚡ | Fast oven mode for testing: minutes become seconds |
| 🌙 / ☀️ | Switch between the cream and dark chocolate themes |
| 🖥 | Move to the next monitor (or press Ctrl+Alt+M anywhere) |
| – | Hide the bakery (or press Ctrl+Alt+B anywhere) |
| × | Close |
| To-do (on the oven) | Open or close the to-do list (or press Ctrl+Alt+T anywhere) |

## Files

| File | What it does |
| --- | --- |
| `main.js` | The desktop windows, their sizes and the centre alarm popup |
| `preload.js` | Safe bridge between the windows and the game |
| `index.html` | The kitchen, decorating, shelf and plate screens |
| `style.css` | Colours, themes, oven glow and animations |
| `data.js` | The 20 flavours, 50 toppings and 30 drizzles |
| `draw.js` | Draws the cookies, toppings, jars and bottles |
| `game.js` | Timers, alarm, dragging, saving, the shelf and eating |
| `todo.html`, `todo.css`, `todo.js` | The to-do list |
| `notify.html`, `notify.js` | The "timer done" popup |
| `build/icon.png`, `build/icon.ico` | The app icon |
