document.addEventListener("DOMContentLoaded", function () {
	const openButton = document.querySelector(".file-open-button");

	openButton.addEventListener("click", function () {
		const filePath = document.getElementById("filePath").value;
		if (filePath) {
			checkFileExists(filePath)
				.then((exists) => {
					if (exists) {
						window.open(`/${filePath}`, "_blank");
					} else {
						alert("File does not exist or is invalid.");
					}
				})
				.catch((error) => {
					console.error("Error checking file:", error);
					alert("An error occurred while checking the file.");
				});
		} else {
			alert("File path is empty. Upload a file first.");
		}
	});
});

function checkFileExists(filePath) {
	return fetch(`/${filePath}`).then((response) => {
		return response.ok;
	});
}
