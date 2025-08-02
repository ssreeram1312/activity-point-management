document.getElementById("deleteButton").addEventListener("click", function () {
	console.log("Delete button clicked");
	var confirmation = confirm("Are you sure you want to delete your profile?");
	if (confirmation) {
		console.log("Confirmation accepted. Submitting form...");
		document.getElementById("deleteForm").submit();
	} else {
		console.log("Confirmation declined. No action taken.");
	}
});
