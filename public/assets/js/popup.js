document
	.getElementById("learnMoreLink")
	.addEventListener("click", function (event) {
		event.preventDefault();
		alert(
			"Steps to fill the form: 1. Upload the certificate. (This only uploads it to the server). 2. Fill the basic Details. 3. Submit the form. 4. Please check if your semester is correct."
		);
	});
