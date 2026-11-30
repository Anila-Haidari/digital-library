// Reader page.
// Load order in reader.html: books.js -> storage.js -> reader.js
// The page opens like: reader.html?id=2

const readerTitle = document.getElementById("readerTitle");
const readerAuthor = document.getElementById("readerAuthor");
const readerActions = document.getElementById("readerActions");
const readerMessage = document.getElementById("readerMessage");
const readerHelp = document.getElementById("readerHelp");
const pdfFrame = document.getElementById("pdfFrame");
const backLink = document.getElementById("backLink");

// Shows a message box (with an optional button)
function showMessage(title, text, buttonText, buttonHref) {
    readerMessage.innerHTML = "";

    const heading = document.createElement("h2");
    heading.textContent = title;

    const paragraph = document.createElement("p");
    paragraph.textContent = text;

    readerMessage.appendChild(heading);
    readerMessage.appendChild(paragraph);

    if (buttonText) {
        const button = document.createElement("a");
        button.className = "btn btn-fill";
        button.href = buttonHref;
        button.textContent = buttonText;
        readerMessage.appendChild(button);
    }

    readerMessage.hidden = false;
    pdfFrame.hidden = true;
    readerHelp.hidden = true;
}

// Uploaded PDFs are saved as text (data URL). Browsers show them better as a Blob.
function dataUrlToBlobUrl(dataUrl) {
    return fetch(dataUrl)
        .then(function (response) { return response.blob(); })
        .then(function (blob) {
            const pdfBlob = new Blob([blob], { type: "application/pdf" });
            return URL.createObjectURL(pdfBlob);
        });
}

// Gives back a URL that the browser can open, or throws an error
function getViewUrl(pdfUrl) {
    if (pdfUrl.indexOf("data:") === 0) {
        return dataUrlToBlobUrl(pdfUrl);
    }

    // A normal file on the server (like books/sample.pdf): check that it exists
    return fetch(pdfUrl, { method: "HEAD" }).then(function (response) {
        if (!response.ok) {
            throw new Error("PDF file not found");
        }
        return pdfUrl;
    });
}

function addActionButtons(viewUrl, book) {
    const openLink = document.createElement("a");
    openLink.className = "btn btn-outline";
    openLink.href = viewUrl;
    openLink.target = "_blank";
    openLink.rel = "noopener";
    openLink.textContent = "Open in new tab";

    const downloadLink = document.createElement("a");
    downloadLink.className = "btn btn-fill";
    downloadLink.href = viewUrl;
    downloadLink.download = book.title + ".pdf";
    downloadLink.textContent = "Download PDF";

    readerActions.appendChild(openLink);
    readerActions.appendChild(downloadLink);
}

// ----- Start -----
const bookId = new URLSearchParams(window.location.search).get("id");
const book = getBookById(bookId);

if (!book) {
    document.title = "Book not found - Digital Library";
    readerTitle.textContent = "Book not found";
    showMessage(
        "Book not found",
        "This book does not exist or it was deleted.",
        "Go to the books",
        "index.html#books"
    );
} else {
    document.title = book.title + " - Digital Library";
    readerTitle.textContent = book.title;
    readerAuthor.textContent = "by " + book.author;
    backLink.href = "details.html?id=" + book.id;
    backLink.textContent = "← Back to book details";

    if (!book.pdfUrl) {
        showMessage(
            "No PDF for this book",
            "This book does not have a PDF file yet, so it cannot be read online.",
            "Back to book details",
            "details.html?id=" + book.id
        );
    } else {
        getViewUrl(book.pdfUrl)
            .then(function (viewUrl) {
                pdfFrame.src = viewUrl;
                pdfFrame.hidden = false;
                readerHelp.hidden = false;
                addActionButtons(viewUrl, book);
            })
            .catch(function () {
                showMessage(
                    "The PDF could not be opened",
                    "The file was not found or it is damaged.",
                    "Back to book details",
                    "details.html?id=" + book.id
                );
            });
    }
}