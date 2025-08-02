document.addEventListener("DOMContentLoaded", function () {
	const uploadForm = document.getElementById("uploadForm");
	const fileInput = document.getElementById("fileUpload");
	const filePathInput = document.getElementById("filePath");

	uploadForm.addEventListener("submit", function (event) {
		event.preventDefault();

		const file = fileInput.files[0];

		const fileSizeInMB = file.size / (1024 * 1024);
		if (fileSizeInMB > 50) {
			alert(
				"File size exceeds the limit of 50MB. Please select a smaller file."
			);
			return;
		}

		const formData = new FormData();
		formData.append("fileUpload", fileInput.files[0]);

		fetch("/upload", {
			method: "POST",
			body: formData,
		})
			.then((response) => response.json())
			.then((data) => {
				filePathInput.value = data.filePath;
				alert("File uploaded successfully!");
			})
			.catch((error) => {
				console.error("Error uploading file:", error);
				alert("Error uploading file.");
			});
	});
});
