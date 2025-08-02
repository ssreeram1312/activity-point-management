document.getElementById("deleteButton").addEventListener("click", function () {
	console.log("Delete button clicked");
	var confirmation = confirm(
		"Are you sure you want to delete your profile? If you want to transfer ownership to another teacher, please provide them with the account details and ask them to update the information. Deleting your account might cause issues for students, as they will not be able to use their accounts until a new teacher's KTU ID is assigned to them."
	);
	if (confirmation) {
		console.log("Confirmation accepted. Submitting form...");
		document.getElementById("deleteForm").submit();
	} else {
		console.log("Confirmation declined. No action taken.");
	}
});
