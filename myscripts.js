import { initializeApp } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-app.js";
import {
  getFirestore, collection, addDoc, onSnapshot,
  query, orderBy, deleteDoc, doc, updateDoc
} from "https://www.gstatic.com/firebasejs/12.9.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCGdW0T0BEEIviD_suPuDdUsl9xPsuw0tQ",
  authDomain: "movieappreview-2515676.firebaseapp.com",
  projectId: "movieappreview-2515676",
  storageBucket: "movieappreview-2515676.firebasestorage.app",
  messagingSenderId: "479308967271",
  appId: "1:479308967271:web:f0770e922a1acd5e1f13c2"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// store all docs for client-side sort
let allDocs = [];

// ─── LISTEN (real-time) ───────────────────────────────────────────────────
const q = query(collection(db, "Movies"), orderBy("movie_name"));

onSnapshot(q, (snapshot) => {
  allDocs = [];
  snapshot.forEach((docSnap) => {
    allDocs.push({ id: docSnap.id, ...docSnap.data() });
  });
  renderTable();
  $('#mainTitle').text(`🎬 Movie Review App`);
});

// ─── RENDER (with sort) ──────────────────────────────────────────────────
function renderTable() {
  const sortKey = $('#sortSelect').val();

  const sorted = [...allDocs].sort((a, b) => {
    const va = a[sortKey] ?? '';
    const vb = b[sortKey] ?? '';
    if (sortKey === 'movie_rating') return vb - va; // high rating first
    return String(va).localeCompare(String(vb));
  });

  let rows = '';
  sorted.forEach((data) => {
    // FIX: parseInt so never NaN
    const rating = parseInt(data.movie_rating) || 0;
    rows += `
      <tr>
        <td>${data.movie_name}</td>
        <td>${data.director_name || '-'}</td>
        <td>${data.release_date || '-'}</td>
        <td>${rating}/5</td>
        <td>${data.movie_review}</td>
        <td>
          <button class="btn btn-warning btn-sm me-1"
            onclick="editReview('${data.id}')">Edit</button>
          <button class="btn btn-danger btn-sm"
            onclick="deleteReview('${data.id}')">Delete</button>
        </td>
      </tr>`;
  });
  $('#reviewList').html(rows);
}

// re-render on sort change
$('#sortSelect').on('change', renderTable);

// ─── ADD REVIEW ──────────────────────────────────────────────────────────
$('#addButton').click(async function () {
  const editId = $('#editDocId').val();

  const movieName   = $('#movieName').val().trim();
  const directorName = $('#directorName').val().trim();
  const releaseDate = $('#releaseDate').val();
  const movieRating = parseInt($('#movieRating').val()); // parseInt — fixes NaN bug
  const movieReview = $('#movieReview').val().trim();

  if (!movieName || !movieReview) {
    alert("Please fill Movie Name and Review at minimum.");
    return;
  }

  const payload = {
    movie_name:    movieName,
    director_name: directorName,
    release_date:  releaseDate,
    movie_rating:  movieRating,
    movie_review:  movieReview,
    review_date:   new Date().toLocaleString()
  };

  if (editId) {
    // UPDATE existing
    await updateDoc(doc(db, "Movies", editId), payload);
    resetForm();
  } else {
    // ADD new
    await addDoc(collection(db, "Movies"), payload);
    resetForm();
  }
});

// ─── EDIT (fill form) ────────────────────────────────────────────────────
window.editReview = function(id) {
  const data = allDocs.find(d => d.id === id);
  if (!data) return;

  $('#movieName').val(data.movie_name);
  $('#directorName').val(data.director_name || '');
  $('#releaseDate').val(data.release_date || '');
  $('#movieRating').val(data.movie_rating || 1);
  $('#movieReview').val(data.movie_review);
  $('#editDocId').val(id);

  $('#addButton').text('Update Review').addClass('edit-mode');
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

// ─── DELETE ──────────────────────────────────────────────────────────────
window.deleteReview = async function(id) {
  if (confirm("Delete this review?")) {
    await deleteDoc(doc(db, "Movies", id));
  }
};

// ─── RESET FORM ──────────────────────────────────────────────────────────
function resetForm() {
  $('#movieName, #directorName, #movieReview').val('');
  $('#releaseDate').val('');
  $('#movieRating').val('1');
  $('#editDocId').val('');
  $('#addButton').text('Add Review').removeClass('edit-mode');
}