const user = sessionStorage.getItem("username");
if (!user) {
    window.location.href = "/";
}

const message = document.getElementById("message");
const results = document.getElementById("results");
const searchBox = document.getElementById("searchBox");

//Adds a heading with counter above search results
function addHeading(text) {
    const h = document.createElement("h3");
    h.className = "section-heading";
    h.textContent = text;
    results.appendChild(h);
}

function reviewCard(r) {
    const card = document.createElement("div");
    card.className = "review-card";

    const heading = document.createElement("h4");
  heading.textContent = r.title + " by " + r.artist;

  const stars = document.createElement("p");
  stars.textContent = "Rating: " + r.rating + " / 5";

  const text = document.createElement("p");
  text.textContent = r.body;

  const by = document.createElement("p");
  by.className = "date";
  by.append("Reviewed by ");
  const who = document.createElement("a");
  who.href = "/profile?user=" + encodeURIComponent(r.username);
  who.textContent = r.username;
  by.appendChild(who);
  by.append(" on " + new Date(r.createdAt).toLocaleDateString());
  
  card.append(heading, stars, text, by);
  addCommentSection(card, r.reviewId);
  return card;
}

async function runSearch() {
    const q = searchBox.value.trim();
    results.textContent = "";

    if (!q) {
        message.textContent = "Type something to search for.";
        return;
    }

    try {
        const response = await fetch("/search-all?q=" + encodeURIComponent(q));
        const data = await response.json();

        const songs = (data.reviews || []).filter(function (r) {return r.itemType === "Song"; });
        const albums = (data.reviews || []).filter(function (r) {return r.itemType === "Album"; });
        
        if (data.users.length === 0 && data.artists.length === 0 && songs.length === 0 && albums.length === 0) {
            message.textContent = "Nothing found.";
            return;
        }

        message.textContent = "";

        //Users Results: click to open their profile
        if (data.users.length > 0) {
            addHeading("Users (" + data.users.length + ")");
            data.users.forEach(function (u) {
                const link = document.createElement("a");
                link.className = "result-link";
                link.href = "/profile?user=" + encodeURIComponent(u.username);
                link.textContent = u.username;
                results.appendChild(link);
            });
        }

        // Artists: click to search that artist's songs and albums
        if (data.artists.length > 0) {
            addHeading("Artists (" + data.artists.length + ")");
            data.artists.forEach(function (a) {
                const link = document.createElement("a");
                link.className = "result-link";
                link.href = "#";
                link.textContent = a.artist + " (" + a.reviewCount + " review" + (a.reviewCount === 1 ? "" : "s") + ")";
                link.addEventListener("click", function (event) {
                    event.preventDefault();
                    searchBox.value = a.artist;
                    runSearch();
                });
                results.appendChild(link);
            });
        }
        
        if (songs.length > 0) {
            addHeading("Songs (" + songs.length + ")");
            songs.forEach(function (r) { results.appendChild(reviewCard(r)); });
        }
        if (albums.length > 0) {
            addHeading("Albums (" + albums.length + ")");
            albums.forEach(function (r) { results.appendChild(reviewCard(r)); });
        }
    } catch (error) {
        message.textContent = "Could not reach the server.";
    }
}

document.getElementById("searchBtn").addEventListener("click", runSearch);

// Pressing Enter also searches
searchBox.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    runSearch();
  }
});
