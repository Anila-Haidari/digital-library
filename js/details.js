// Details page.
// Load order in details.html: books.js -> storage.js -> details.js
// The page opens like: details.html?id=2

const detailsBox = document.getElementById("bookDetails");
const relatedSection = document.getElementById("relatedSection");
const relatedList = document.getElementById("relatedList");

// Small helper: makes an element with a class and a text
function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) {
        element.className = className;
    }
    if (text !== undefined) {
        element.textContent = text;
    }
    return element;
}

// If a cover image is missing, make a cover locally instead
function setCover(image, book) {
    image.alt = "Cover of " + book.title;
    image.onerror = function () {
        image.onerror = null;
        image.src = makeCover(book.title, book.author, book.category);
    };
    image.src = book.cover || makeCover(book.title, book.author, book.category);
}

// Stars like ★★★★☆ (rating is out of 5)
function createStars(rating) {
    const stars = createElement("span", "stars");
    const filled = Math.round(rating);

    for (let i = 1; i <= 5; i++) {
        const star = createElement("span", i <= filled ? "" : "empty", "★");
        stars.appendChild(star);
    }

    return stars;
}

function showNotFound() {
    document.title = "Book not found - Digital Library";
    detailsBox.innerHTML = "";

    const box = createElement("div", "not-found");
    box.appendChild(createElement("h1", "", "Book not found"));
    box.appendChild(createElement("p", "", "This book does not exist or it was deleted."));

    const link = createElement("a", "btn btn-fill", "Go to the books");
    link.href = "index.html#books";
    box.appendChild(link);

    detailsBox.appendChild(box);
}

function showBook(book) {
    document.title = book.title + " - Digital Library";
    detailsBox.innerHTML = "";

    const wrapper = createElement("article", "book-detail");

    // Cover
    const cover = createElement("img", "detail-cover");
    setCover(cover, book);

    // Information
    const info = createElement("div", "detail-info");
    info.appendChild(createElement("h1", "", book.title));
    info.appendChild(createElement("p", "detail-author", "by " + book.author));
    info.appendChild(createElement("span", "detail-category", book.category));

    const rating = createElement("div", "detail-rating");
    if (book.rating > 0) {
        rating.appendChild(createStars(book.rating));
        rating.appendChild(createElement("span", "rating-number", Number(book.rating).toFixed(1) + " / 5"));
    } else {
        rating.textContent = "No rating yet";
    }
    info.appendChild(rating);

    info.appendChild(createElement("p", "detail-description", book.description));

    // Buttons
    if (book.pdfUrl) {
        const actions = createElement("div", "detail-actions");

        const readLink = createElement("a", "btn btn-fill", "Read online");
        readLink.href = "reader.html?id=" + book.id;

        const downloadLink = createElement("a", "btn btn-outline", "Download PDF");
        downloadLink.href = book.pdfUrl;
        downloadLink.download = book.title + ".pdf";

        actions.appendChild(readLink);
        actions.appendChild(downloadLink);
        info.appendChild(actions);
    } else {
        info.appendChild(createElement("p", "no-pdf", "There is no PDF file for this book yet."));
    }

    wrapper.appendChild(cover);
    wrapper.appendChild(info);
    detailsBox.appendChild(wrapper);
}

// Other books from the same category (up to 4)
function showRelated(book) {
    const others = getAllBooks().filter(function (item) {
        return item.category === book.category && item.id !== book.id;
    }).slice(0, 4);

    if (others.length === 0) {
        return;
    }

    relatedList.innerHTML = "";

    others.forEach(function (item) {
        const card = createElement("a", "related-card");
        card.href = "details.html?id=" + item.id;

        const image = createElement("img");
        setCover(image, item);

        card.appendChild(image);
        card.appendChild(createElement("h3", "", item.title));
        card.appendChild(createElement("p", "", item.author));
        relatedList.appendChild(card);
    });

    relatedSection.hidden = false;
}

// ----- Start -----
const bookId = new URLSearchParams(window.location.search).get("id");
const currentBook = getBookById(bookId);

if (currentBook) {
    showBook(currentBook);
    showRelated(currentBook);
} else {
    showNotFound();
}