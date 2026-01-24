const canvas = document.getElementById("canvasArea");
const rectTool = document.getElementById("rectTool");
const textTool = document.getElementById("textTool");
const layersContainer = document.getElementById("layersContainer");


// 🔹 Save canvas size for Run feature (one time)
function saveCanvasMeta() {
  localStorage.setItem("canvasMeta", JSON.stringify({
    width: canvas.clientWidth,
    height: canvas.clientHeight
  }));
}

saveCanvasMeta();
window.addEventListener("resize", saveCanvasMeta);


let activeTool = null;
let selectedElement = null; // currently selected element

// 🔹 Generate unique ID
function generateId(type) {
  return type + "_" + Date.now();
}

// Rectangle tool
rectTool.addEventListener("click", () => {
  activeTool = "rectangle";
  canvas.classList.add("placing");
});

// Text tool
textTool.addEventListener("click", () => {
  activeTool = "text";
  canvas.classList.add("placing");
});

let widthPercent = 0;
let heightPercent = 0;

// Canvas click → create element
canvas.addEventListener("click", (e) => {
  if (!activeTool) return;

  const div = document.createElement("div");
  div.classList.add("canvas-item");

  const rect = canvas.getBoundingClientRect();
 const leftPx = e.clientX - rect.left;
const topPx = e.clientY - rect.top;

const leftPercent = (leftPx / canvas.clientWidth) * 100;
const topPercent = (topPx / canvas.clientHeight) * 100;

div.style.left = leftPercent + "%";
div.style.top = topPercent + "%";


  let elementId;

  const canvasWidth = canvas.clientWidth;
const canvasHeight = canvas.clientHeight;
if (activeTool === "rectangle") {
  div.classList.add("rectangle-item");
  elementId = generateId("rectangle");
  div.id = elementId;

  const defaultW = 200;
  const defaultH = 150;

  widthPercent = (defaultW / canvas.clientWidth) * 100;
  heightPercent = (defaultH / canvas.clientHeight) * 100;

  div.style.width = widthPercent + "%";
  div.style.height = heightPercent + "%";
}



if (activeTool === "text") {
    div.classList.add("text-item");
    elementId = generateId("text");
    div.id = elementId;
    div.contentEditable = "true";
    div.innerText = "Text";
    
    // YAHAN FIX HAI:
    div.style.backgroundColor = "transparent"; // Background hatane ke liye
    div.style.color = "#000000";               // Default text color black
    
    div.style.minWidth = "50px";
    div.style.minHeight = "20px";
    div.style.maxWidth = "200px";

    div.addEventListener("input", () => {
        updateElementText(elementId, div.innerText);
    });

    // Initial size calculation
    widthPercent = (div.offsetWidth / canvas.clientWidth) * 100;
    heightPercent = (div.offsetHeight / canvas.clientHeight) * 100;
}


  canvas.appendChild(div);

  // Save in localStorage
  let parentId = selectedElement ? selectedElement.id : null;
 saveToLocalStorage(
  elementId,
  activeTool,
  parentId,
  leftPercent,
  topPercent,
  widthPercent,
  heightPercent
);




  // Update sidebar
  updateLayersUI();

  // Reset
  activeTool = null;
  canvas.classList.remove("placing");
  updateInputs();
});
// ----------------------------
// Canvas mousedown → select/deselect elements
// ----------------------------



// Select element on canvas
function updateLayersUI() {
  layersContainer.innerHTML = "";
  const elements = JSON.parse(localStorage.getItem("canvasElements")) || [];
  renderLayers(elements);

  // Sidebar click → highlight canvas element
  addSidebarClickListeners();
}

function addSidebarClickListeners() {
  const layerItems = document.querySelectorAll(".layer-item");

  layerItems.forEach(item => {
    item.addEventListener("click", () => {
      const id = item.innerText;
      const el = document.getElementById(id);
      if (!el) return;

      // Deselect previous canvas element
      if (selectedElement) selectedElement.classList.remove("selected");

      // Remove previous sidebar highlight
      document.querySelectorAll(".layer-item.selected").forEach(s => s.classList.remove("selected"));

      // Select new canvas element
      selectedElement = el;
      selectedElement.classList.add("selected");

      // Highlight corresponding sidebar item
      item.classList.add("selected");

      // Scroll canvas element into view
      selectedElement.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });
}


// 🔹 Save element in localStorage with position & parent info
function saveToLocalStorage(id, type, parentId, left, top, width, height) {
  let elements = JSON.parse(localStorage.getItem("canvasElements")) || [];

  elements.push({
    id,
    type,
    parentId,
    left,
    top,
    width,
    height,
    rotation: 0,
    fill: type === "rectangle" ? "#dddddd" : "#000000",
   text: activeTool === "text" ? "Text" : ""

  });

  localStorage.setItem("canvasElements", JSON.stringify(elements));
}


// Recursive render layers in sidebar
function renderLayers(elements, parentId = null, container = layersContainer, indent = 0) {
  elements
    .filter(el => el.parentId === parentId)
    .forEach(el => {
      const div = document.createElement("div");
      div.classList.add("layer-item");
      div.style.paddingLeft = indent + "px";
      div.innerText = el.id;
      container.appendChild(div);

      renderLayers(elements, el.id, container, indent + 20);
    });
}

// Update sidebar




// Delete selected element with Backspace
// Delete selected element with Backspace
document.addEventListener("keydown", (e) => {
    // 1. Check karein ki kya focus kisi input, textarea ya editable text par toh nahi hai
    const isEditing = 
        document.activeElement.tagName === "INPUT" || 
        document.activeElement.tagName === "TEXTAREA" || 
        document.activeElement.isContentEditable;

    // 2. Agar user kuch type kar raha hai ya value mita raha hai, toh function se bahar nikal jayein
    if (isEditing) {
        return; // Yahan se code ruk jayega, element delete nahi hoga
    }

    // 3. Agar user editing nahi kar raha aur Backspace dabata hai, tabhi delete karein
    if (e.key === "Backspace" && selectedElement) {
        e.preventDefault();

        const idToDelete = selectedElement.id;
        canvas.removeChild(selectedElement);
        removeElementFromLocalStorage(idToDelete);
        updateLayersUI();
        selectedElement = null;
        updateInputs(); // Inputs ko khaali karne ke liye
    }
});
// Recursive delete from localStorage
function removeElementFromLocalStorage(id) {
  let elements = JSON.parse(localStorage.getItem("canvasElements")) || [];

  // Delete children first
  const children = elements.filter(el => el.parentId === id);
  children.forEach(child => removeElementFromLocalStorage(child.id));

  // Delete this element
  elements = elements.filter(el => el.id !== id);
  localStorage.setItem("canvasElements", JSON.stringify(elements));
}

// Restore canvas from localStorage on page load
window.addEventListener("DOMContentLoaded", () => {
  const elements = JSON.parse(localStorage.getItem("canvasElements")) || [];

  elements.forEach(el => {
    const div = document.createElement("div");
    div.id = el.id;
    div.classList.add("canvas-item");
    if(el.type === "rectangle") div.classList.add("rectangle-item");
    if(el.type === "text") div.classList.add("text-item");

    div.style.position = "absolute";
    div.style.left = el.left + "%";
    div.style.top = el.top + "%";
    div.style.width = el.width + "%";
    div.style.height = el.height + "%";
    div.style.transform = `rotate(${el.rotation || 0}deg)`;

    if(el.type === "rectangle") div.style.backgroundColor = el.fill;
    if(el.type === "text") {
      div.style.color = el.fill;
      div.innerText = el.text || "Text";
      div.contentEditable = "true";
      div.addEventListener("input", () => updateElementText(el.id, div.innerText));
    }

    canvas.appendChild(div);
  });

  updateLayersUI();
});



const posXInput = document.getElementById("posX");
const posYInput = document.getElementById("posY");

// Canvas click → select element and update sidebar inputs
canvas.addEventListener("mousedown", (e) => {
    const target = e.target.closest(".canvas-item"); // Behtar selection
    if (!target) {
        // Agar khali jagah click kiya to deselect karein
        if (selectedElement) selectedElement.classList.remove("selected");
        selectedElement = null;
        updateInputs();
        return;
    }

    // Element select karein
    if (selectedElement) selectedElement.classList.remove("selected");
    selectedElement = target;
    selectedElement.classList.add("selected");
    updateInputs();

    // Mouse ki current position aur element ki position ka difference (Offset)
    const rect = canvas.getBoundingClientRect();
    const itemRect = selectedElement.getBoundingClientRect();
    
    // Offset nikalna zaroori hai taaki element cursor ke tip se na chipke, 
    // balki jahan se pakda hai wahan se move ho
    let offsetX = e.clientX - itemRect.left;
    let offsetY = e.clientY - itemRect.top;

    function onMouseMove(e) {
        if (!selectedElement) return;

        // Nayi position calculation (Pixels mein)
        let newLeftPx = e.clientX - rect.left - offsetX;
        let newTopPx = e.clientY - rect.top - offsetY;

        // Boundary Check (Canvas se bahar na jaye)
        const maxLeft = canvas.clientWidth - selectedElement.offsetWidth;
        const maxTop = canvas.clientHeight - selectedElement.offsetHeight;

        newLeftPx = Math.max(0, Math.min(newLeftPx, maxLeft));
        newTopPx = Math.max(0, Math.min(newTopPx, maxTop));

        // Percentage mein convert karein (Responsive rakhne ke liye)
        const leftPercent = (newLeftPx / canvas.clientWidth) * 100;
        const topPercent = (newTopPx / canvas.clientHeight) * 100;

        selectedElement.style.left = leftPercent + "%";
        selectedElement.style.top = topPercent + "%";

        // LocalStorage update karein
        updateElementPosition(selectedElement.id, leftPercent, topPercent);

        // Sidebar inputs update karein
        posXInput.value = Math.round(newLeftPx);
        posYInput.value = Math.round(newTopPx);
    }

    function onMouseUp() {
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
    }

    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);

    e.stopPropagation(); 
});


// Input change → move element in real-time
[posXInput, posYInput].forEach(input => {
  input.addEventListener("input", () => {
    if (!selectedElement) return;

    // Get new values
    const newLeft = parseInt(posXInput.value);
    const newTop = parseInt(posYInput.value);

    // Only update if valid number
    if (!isNaN(newLeft)) {
      const leftPercent = (newLeft / canvas.clientWidth) * 100;
  selectedElement.style.left = leftPercent + "%";
    }

    if (!isNaN(newTop)) {
       const topPercent = (newTop / canvas.clientHeight) * 100;
  selectedElement.style.top = topPercent + "%";

    // Update localStorage with valid numbers only
    updateElementPosition(
  selectedElement.id,
  (newLeft / canvas.clientWidth) * 100,
  (newTop / canvas.clientHeight) * 100
);
}
  });
});
const rotationInput = document.getElementById("rotationInput");

// Rotate selected element


rotationInput.addEventListener("input", () => {
  if (!selectedElement) return;

  const angle = rotationInput.value === "" ? 0 : Number(rotationInput.value);

  selectedElement.style.transform = `rotate(${angle}deg)`;

  updateRotationInLocalStorage(selectedElement.id, angle);
});


// Save rotation in localStorage
function updateRotationInLocalStorage(id, angle) {
  let elements = JSON.parse(localStorage.getItem("canvasElements")) || [];
  elements = elements.map(el => {
    if (el.id === id) {
   el.rotation = angle;
    }
    return el;
  });
  localStorage.setItem("canvasElements", JSON.stringify(elements));
}


// LocalStorage update function
function updateElementPosition(id, left, top) {
  let elements = JSON.parse(localStorage.getItem("canvasElements")) || [];
  elements = elements.map(el => {
    if (el.id === id) {
      el.left = left;
      el.top = top;
    }
    return el;
  });
  localStorage.setItem("canvasElements", JSON.stringify(elements));
}
const fillColorPicker = document.getElementById("fillColorPicker");
const fillHexInput = document.getElementById("fillHexInput");

// APPLY FILL COLOR
function applyFillColor(color) {
  if (!selectedElement) return;

  // rectangle → background
  if (selectedElement.classList.contains("rectangle-item")) {
    selectedElement.style.backgroundColor = color;
  }

  // text → text color
  if (selectedElement.classList.contains("text-item")) {
    selectedElement.style.color = color;
  }

  // save to localStorage
  let elements = JSON.parse(localStorage.getItem("canvasElements")) || [];
  elements = elements.map(el => {
    if (el.id === selectedElement.id) {
      el.fill = color;
    }
    return el;
  });
  localStorage.setItem("canvasElements", JSON.stringify(elements));
}

// COLOR PICKER CHANGE
fillColorPicker.addEventListener("input", (e) => {
  const color = e.target.value;
  fillHexInput.value = color;
  applyFillColor(color);
});

// HEX INPUT CHANGE
fillHexInput.addEventListener("input", (e) => {
  const color = e.target.value;
  if (!color.startsWith("#") || color.length !== 7) return;

  fillColorPicker.value = color;
  applyFillColor(color);
});

widthInput.addEventListener("input", () => {
  if (!selectedElement) return;

  const w = parseInt(widthInput.value);
  if (isNaN(w)) return;

  const widthPercent = (w / canvas.clientWidth) * 100;
  selectedElement.style.width = widthPercent + "%";

  updateElementSize(
    selectedElement.id,
    widthPercent,                              // ✅ % save
    parseFloat(selectedElement.style.height)   // ✅ already %
  );
});
;





heightInput.addEventListener("input", () => {
  if (!selectedElement) return;

  const h = parseInt(heightInput.value);
  if (isNaN(h)) return;

  const heightPercent = (h / canvas.clientHeight) * 100;
  selectedElement.style.height = heightPercent + "%";

  updateElementSize(
    selectedElement.id,
    parseFloat(selectedElement.style.width), // %
    heightPercent                             // %
  );
});

function updateElementSize(id, width, height) {
  let elements = JSON.parse(localStorage.getItem("canvasElements")) || [];
  elements = elements.map(el => {
    if (el.id === id) {
      el.width = width;   // %
      el.height = height; // %
    }
    return el;
  });
  localStorage.setItem("canvasElements", JSON.stringify(elements));
}

function updateInputs() {
    if (selectedElement) {
        // Element selected → show actual values
        posXInput.value = parseInt(selectedElement.style.left) || 0;
        posYInput.value = parseInt(selectedElement.style.top) || 0;
       widthInput.value = Math.round(
  (parseFloat(selectedElement.style.width) / 100) * canvas.clientWidth
);

heightInput.value = Math.round(
  (parseFloat(selectedElement.style.height) / 100) * canvas.clientHeight
);

    } else {
        // No element selected → show placeholders
        posXInput.value = "";
        posYInput.value = "";
        widthInput.value = "";
        heightInput.value = "";
    }
}
function updateElementText(id, text) {
    let elements = JSON.parse(localStorage.getItem("canvasElements")) || [];
    elements = elements.map(el => {
        if (el.id === id) {
            el.text = text;   // save text in localStorage
        }
        return el;
    });
    localStorage.setItem("canvasElements", JSON.stringify(elements));
}

const runBtn = document.getElementById("runBtn");

// Run button click → show canvas elements in new window
runBtn.addEventListener("click", () => {
  const elements = JSON.parse(localStorage.getItem("canvasElements")) || [];
  const meta = JSON.parse(localStorage.getItem("canvasMeta"));

  if (!meta) {
    alert("Canvas meta not found");
    return;
  }

  const designW = meta.width;
  const designH = meta.height;

  const screenW = window.innerWidth;
  const screenH = window.innerHeight;

  const scaleX = screenW / designW;
  const scaleY = screenH / designH;

  const runWindow = window.open("", "_blank");

  let htmlContent = `
    <html>
    <head>
      <title>Run Output</title>
      <style>
        body { margin:0; padding:0; overflow:hidden; }
      </style>
    </head>
    <body>
  `;

  elements.forEach(el => {

    const leftPx   = (el.left / 100) * designW * scaleX;
    const topPx    = (el.top / 100) * designH * scaleY;
    const widthPx  = (el.width / 100) * designW * scaleX;
    const heightPx = (el.height / 100) * designH * scaleY;

    if (el.type === "rectangle") {
      htmlContent += `
        <div style="
          position:absolute;
          left:${leftPx}px;
          top:${topPx}px;
          width:${widthPx}px;
          height:${heightPx}px;
          background:${el.fill};
          transform: rotate(${el.rotation || 0}deg);
        "></div>
      `;
    }

    if (el.type === "text") {
      htmlContent += `
        <div style="
          position:absolute;
          left:${leftPx}px;
          top:${topPx}px;
          width:${widthPx}px;
          height:${heightPx}px;
          color:${el.fill};
          transform: rotate(${el.rotation || 0}deg);
          white-space:pre-wrap;
        ">${el.text || "Text"}</div>
      `;
    }

  });

  htmlContent += `</body></html>`;

  runWindow.document.open();
  runWindow.document.write(htmlContent);
  runWindow.document.close();
});

document.getElementById("exportBtn").addEventListener("click", () => {
    if (!selectedElement) {
        alert("Please select a parent element to export");
        return;
    }

    const elements = JSON.parse(localStorage.getItem("canvasElements")) || [];
    const meta = JSON.parse(localStorage.getItem("canvasMeta"));
    if (!meta) return;

    // 1. Selected element dhundo
    const mainEl = elements.find(e => e.id === selectedElement.id);
    if (!mainEl) return;

    // 2. Uske saare children dhundo (Direct and Indirect)
    // Hum ek list banayenge jisme main element aur uske andar ke saare elements honge
    let exportList = [];
    
    function findChildren(parentId) {
        const children = elements.filter(e => e.parentId === parentId);
        children.forEach(child => {
            exportList.push(child);
            findChildren(child.id); // Recursion: bache ke andar ke bache
        });
    }

    exportList.push(mainEl); // Main parent ko add kiya
    findChildren(mainEl.id); // Saare nested elements ko add kiya

    // 3. HTML Content generate karein
    const designW = meta.width;
    const designH = meta.height;

    let htmlBody = "";

    exportList.forEach(el => {
        const leftPx = (el.left / 100) * designW;
        const topPx = (el.top / 100) * designH;
        const widthPx = (el.width / 100) * designW;
        const heightPx = (el.height / 100) * designH;

        let style = `
            position: absolute;
            left: ${leftPx}px;
            top: ${topPx}px;
            width: ${widthPx}px;
            height: ${heightPx}px;
            transform: rotate(${el.rotation || 0}deg);
            box-sizing: border-box;
        `;

        if (el.type === "rectangle") {
            style += `background: ${el.fill};`;
            htmlBody += `<div id="${el.id}" style="${style}"></div>`;
        } else if (el.type === "text") {
            style += `color: ${el.fill}; background: transparent; white-space: pre-wrap; font-family: sans-serif;`;
            htmlBody += `<div id="${el.id}" style="${style}">${el.text || ""}</div>`;
        }
    });

    let finalHtml = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Exported Group</title>
    <style>
        body { margin: 0; background: #f4f4f4; overflow: hidden; }
    </style>
</head>
<body>
    ${htmlBody}
</body>
</html>`;

    const blob = new Blob([finalHtml], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `group-export-${mainEl.id}.html`;
    a.click();
    URL.revokeObjectURL(url);
});



// Function to move element by pixels
function moveElementY(pixels) {
    if (!selectedElement) return;

    const rect = canvas.getBoundingClientRect();
    const itemRect = selectedElement.getBoundingClientRect();
    
    // Current Top in Pixels
    let currentTopPx = (parseFloat(selectedElement.style.top) / 100) * canvas.clientHeight;
    let newTopPx = currentTopPx + pixels;

    // Boundary check
    const maxTop = canvas.clientHeight - selectedElement.offsetHeight;

    if (newTopPx < 0) newTopPx = 0;
    if (newTopPx > maxTop) newTopPx = maxTop;

    // Convert back to %
    const topPercent = (newTopPx / canvas.clientHeight) * 100;
    selectedElement.style.top = topPercent + "%";

    // Update LocalStorage and Inputs
    updateElementPosition(selectedElement.id, parseFloat(selectedElement.style.left), topPercent);
    posYInput.value = Math.round(newTopPx);
}

// 1. Button Click Listeners
document.getElementById("moveUpBtn").addEventListener("click", () => moveElementY(-5));
document.getElementById("moveDownBtn").addEventListener("click", () => moveElementY(5));

// 2. Keyboard Key Listeners (ArrowUp and ArrowDown)
document.addEventListener("keydown", (e) => {
    // Agar user text box mein likh raha hai toh move mat karo
    const isEditing = document.activeElement.tagName === "INPUT" || 
                      document.activeElement.tagName === "TEXTAREA" || 
                      document.activeElement.isContentEditable;
    if (isEditing || !selectedElement) return;

    if (e.key === "ArrowUp") {
        e.preventDefault(); // Page scroll hone se rokein
        moveElementY(-5);
    }
    if (e.key === "ArrowDown") {
        e.preventDefault();
        moveElementY(5);
    }
});









