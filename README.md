# 🏡 ArchiMind – Smart 2D & 3D Home Floor Plan Designer

**ArchiMind** is a browser-based architectural design tool that helps users generate, customize, and visualize home floor plans. It combines rule-based layout generation, interactive 2D editing, 3D visualization, automatic furniture placement, and space analysis in one lightweight application.

Design your home layout, customize every room, explore it in 3D, and export your designs — without installing complex architectural software.

## ✨ Key Features

### 🏠 1. Smart Floor Plan Generation
- Generate home layouts using plot width and depth.
- Configure 1–5 bedrooms.
- Configure 1–3 bathrooms.
- Enable or disable dining rooms.
- Add optional study or office spaces.
- Generate up to 8 layout variations.
- Create layouts using simple text prompts.

**Example prompt:**
`3 BHK, 2 bathrooms, study, 14x11`

### 🎨 2. Interactive 2D Floor Plan Editor
- View room layouts on a 2D canvas.
- Select and move individual rooms.
- Resize rooms using interactive controls.
- Rename rooms and change room types.
- Customize floor colors.
- Add or delete rooms.
- View room dimensions and areas.

### 🧊 3. 3D Architectural Visualization
- Convert generated floor plans into 3D views.
- Rotate the 3D model.
- Zoom in and out.
- Pan around the building.
- Enable or disable cutaway walls.
- Customize wall colors.
- Reset the 3D camera.

### 🛋️ 4. Automatic Furniture Placement
- Automatically furnish generated rooms.
- Add furniture manually.
- Drag and reposition furniture.
- Rotate furniture.
- Remove individual furniture items.
- Detect furniture overlaps and placement problems.

**Supported furniture includes:**
- Beds and wardrobes
- Sofas and armchairs
- Dining tables
- Kitchen counters and appliances
- Desks and bookshelves
- Toilets, wash basins and showers
- Coffee tables and plants

### 📊 5. Smart Space Analysis
- Calculate total room area.
- Calculate remaining open plot area.
- Display corridor area percentage.
- Calculate a rule-based layout score.
- Show individual room areas.
- Display furniture utilization.
- Identify room overlap and accessibility issues.
- Highlight furniture placement conflicts.

### 💾 6. Save, Load & Export
- Automatically save layouts in browser storage.
- Export floor plans as PNG images.
- Save complete plans as JSON files.
- Import previously saved JSON plans.
- Undo previous editing operations.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Interface styling and responsive layout |
| JavaScript | Application logic and interactions |
| HTML Canvas | 2D floor-plan rendering |
| Three.js | 3D architectural visualization |
| Local Storage | Automatic browser-side saving |
| Node.js | Running project tests |

## 📂 Project Structure

```text
ArchiMind/
│
├── index.html
│
├── css/
│   └── style.css
│
├── js/
│   ├── app.js
│   ├── core.js
│   ├── view2d.js
│   ├── view3d.js
│   │
│   └── vendor/
│       ├── three.min.js
│       └── THREE-LICENSE.txt
│
├── tests/
│   └── test.js
│
└── README.md
```

## 🚀 Getting Started

### Requirements
- Windows, Linux or macOS
- A modern web browser
- No additional installation required

### Run Locally

1. Download or clone this repository.
2. Extract the project ZIP if downloaded.
3. Open the `ArchiMind` project folder.
4. Double-click `index.html`.
5. Start designing your home!

No backend server, API key, or internet connection is required for the core application.

## 🧪 Running Tests

Node.js is required for the automated test suite.

Open a terminal inside the project directory and execute:

```bash
node tests/test.js
```

The test suite checks generated layouts across multiple plot dimensions, bedroom and bathroom configurations, furniture placement, and text prompt parsing.

## ⚙️ How the Design Engine Works

ArchiMind uses a JavaScript-based rule engine to interpret room requirements and generate floor-plan concepts.

1. **Input Processing:** Reads room requirements and plot dimensions.
2. **Layout Generation:** Divides the plot into rooms and corridor spaces.
3. **Opening Generation:** Determines suitable door and window positions.
4. **Furniture Placement:** Searches for available positions while avoiding collisions and blocked doorways.
5. **Space Analysis:** Evaluates room dimensions, accessibility, furniture conflicts and layout quality.
6. **Visualization:** Displays the resulting design using Canvas and Three.js.

**Note:** The current implementation uses rule-based algorithms, not a trained machine-learning model or external generative AI API.

## ⚠️ Current Limitations

- Supports rectangular rooms.
- Supports single-floor concept layouts.
- Layout analysis uses design rules of thumb.
- Does not perform structural engineering or building-code validation.
- Generated designs should be reviewed by a qualified architect or engineer before construction.

## 🔮 Future Improvements

- AI-powered natural-language design assistance.
- Multi-floor building design.
- Advanced architectural object libraries.
- Realistic materials and lighting.
- Detailed dimension and measurement tools.
- PDF floor-plan export.
- More advanced architectural validation.

## 👨‍💻 Developer

**Ebinezer Jeba Samuel**

Aspiring Software Engineer | AI & ML Enthusiast

- GitHub: https://github.com/Ebinezer-cloud
- LinkedIn: https://www.linkedin.com/in/ebinezer-n-ab8b61392/
- LeetCode: https://leetcode.com/u/Ebinezer-cloud/

---

⭐ If you find ArchiMind interesting, consider starring the repository!

**ArchiMind – Imagine Your Space. Design Your Future.**

----
⭐ If you find ArchiMind interesting, consider starring the repository!

**ArchiMind – Imagine Your Space. Design Your Future.**
