// Upload page.
// Load order in upload.html: books.js -> storage.js -> upload.js

// Limits (LocalStorage is small, about 5 MB for the whole site)
const MAX_PDF_MB = 1.5;
const MAX_COVER_MB = 5; // size of the original image; it is shrunk before saving

const form = document.getElementById("uploadForm");
const titleInput = document.getElementById("title");
const authorInput = document.getElementById("author");
const categoryInput = document.getElementById("category");
const descriptionInput = document.getElementById("description");
const coverInput = document.getElementById("coverFile");
const coverPreview = document.getElementById("coverPreview");
const pdfInput = document.getElementById("pdfFile");
const pdfHint = document.getElementById("pdfHint");
const submitButton = document.getElementById("submitButton");
const messageBox = document.getElementById("formMessage");
const myBooksList = document.getElementById("myBooksList");

pdfHint.textContent = "PDF only, up to " + MAX_PDF_MB + " MB.";

// ----- Messages -----
function showMessage(text, type) {
    messageBox.textContent = text;
    messageBox.className = "form-message " + type;
}

function clearMessage() {
    messageBox.textContent = "";
    messageBox.className = "form-message";
}

// ----- Reading files -----
function readFileAsDataURL(file) {
    return new Promise(function (resolve, reject) {
        const reader = new FileReader();
        reader.onload = function () { resolve(reader.result); };
        reader.onerror = function () { reject(reader.error); };
        reader.readAsDataURL(file);
    });
}

// Shrinks the chosen image to a 300x400 cover (small enough for LocalStorage)
function makeCoverFromImage(file) {
    return readFileAsDataURL(file).then(function (dataUrl) {
        return new Promise(function (resolve, reject) {
            const image = new Image();

            image.onload = function () {
                const canvas = document.createElement("canvas");
                canvas.width = 300;
                canvas.height = 400;
                const context = canvas.getContext("2d");

                // Fill the whole cover and crop the extra part
                const scale = Math.max(300 / image.width, 400 / image.height);
                const width = image.width * scale;
                const height = image.height * scale;

                context.fillStyle = "#ffffff";
                context.fillRect(0, 0, 300, 400);
                context.drawImage(image, (300 - width) / 2, (400 - height) / 2, width, height);

                resolve(canvas.toDataURL("image/jpeg", 0.8));
            };

            image.onerror = function () { reject(new Error("Invalid image")); };
            image.src = dataUrl;
        });
    });
}

// ----- Cover preview -----
let previewUrl = null;

function resetCoverPreview() {
    if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        previewUrl = null;
    }
    coverPreview.hidden = true;
    coverPreview.removeAttribute("src");
}

coverInput.addEventListener("change", function () {
    resetCoverPreview();

    const file = coverInput.files[0];
    if (file && file.type.indexOf("image/") === 0) {
        previewUrl = URL.createObjectURL(file);
        coverPreview.src = previewUrl;
        coverPreview.hidden = false;
    }
});

// ----- Checking the files -----
function checkFiles(coverFile, pdfFile) {
    if (coverFile) {
        if (coverFile.type.indexOf("image/") !== 0) {
            return "The cover must be an image file.";
        }
        if (coverFile.size > MAX_COVER_MB * 1024 * 1024) {
            return "The cover image is too big (maximum " + MAX_COVER_MB + " MB).";
        }
    }

    if (pdfFile) {
        const isPdf = pdfFile.type === "application/pdf" || pdfFile.name.toLowerCase().endsWith(".pdf");
        if (!isPdf) {
            return "The book file must be a PDF.";
        }
        if (pdfFile.size > MAX_PDF_MB * 1024 * 1024) {
            return "The PDF is too big (maximum " + MAX_PDF_MB + " MB).";
        }
    }

    return "";
}

// ----- Submit -----
form.addEventListener("submit", async function (event) {
    event.preventDefault();
    clearMessage();

    const title = titleInput.value.trim();
    const author = authorInput.value.trim();
    const category = categoryInput.value;
    const description = descriptionInput.value.trim();
    const coverFile = coverInput.files[0];
    const pdfFile = pdfInput.files[0];

    if (!title || !author || !category || !description) {
        showMessage("Please fill in all the required fields.", "error");
        return;
    }

    const fileError = checkFiles(coverFile, pdfFile);
    if (fileError) {
        showMessage(fileError, "error");
        return;
    }

    submitButton.disabled = true;
    showMessage("Saving the book...", "info");

    try {
        const cover = coverFile
            ? await makeCoverFromImage(coverFile)
            : makeCover(title, author, category);

        const pdfUrl = pdfFile ? await readFileAsDataURL(pdfFile) : "";

        const book = {
            id: Date.now(),
            title: title,
            author: author,
            category: category,
            description: description,
            cover: cover,
            pdfUrl: pdfUrl,
            rating: 0
        };

        if (addBook(book)) {
            form.reset();
            resetCoverPreview();
            showMessage("The book was uploaded successfully.", "success");
            showMyBooks();
        } else {
            showMessage("The book could not be saved. The browser storage is probably full. Try a smaller PDF or delete an old book.", "error");
        }
    } catch (error) {
        console.error(error);
        showMessage("Error: " + error.message, "error");
    } finally {
        submitButton.disabled = false;
    }
});

// ----- My uploaded books -----
function createBookItem(book) {
    const item = document.createElement("div");
    item.className = "my-book";

    const cover = document.createElement("img");
    cover.className = "my-book-cover";
    cover.src = book.cover;
    cover.alt = "Cover of " + book.title;

    const info = document.createElement("div");
    info.className = "my-book-info";

    const title = document.createElement("h3");
    title.textContent = book.title;

    const meta = document.createElement("p");
    meta.className = "my-book-meta";
    meta.textContent = book.author + " · " + book.category + " · " +
        (book.pdfUrl ? "PDF attached" : "No PDF");

    info.appendChild(title);
    info.appendChild(meta);

    const actions = document.createElement("div");
    actions.className = "my-book-actions";

    const viewLink = document.createElement("a");
    viewLink.className = "btn-small";
    viewLink.href = "details.html?id=" + book.id;
    viewLink.textContent = "View";

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "btn-small btn-danger";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", function () {
        if (confirm('Delete "' + book.title + '"?')) {
            deleteBook(book.id);
            showMyBooks();
        }
    });

    actions.appendChild(viewLink);
    actions.appendChild(deleteButton);

    item.appendChild(cover);
    item.appendChild(info);
    item.appendChild(actions);

    return item;
}

function showMyBooks() {
    const books = getUploadedBooks();
    myBooksList.innerHTML = "";

    if (books.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-text";
        empty.textContent = "You have not uploaded any books yet.";
        myBooksList.appendChild(empty);
        return;
    }

    books.slice().reverse().forEach(function (book) {
        myBooksList.appendChild(createBookItem(book));
    });
}

showMyBooks();