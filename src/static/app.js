document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  const activityCards = new Map();

  function updateActivityCard(activityName, activityCard) {
    activityCard.participantsHeading.textContent =
      `Participants (${activityCard.participants.length})`;
    activityCard.availabilityCount.textContent =
      `${activityCard.maxParticipants - activityCard.participants.length} spots left`;
    activityCard.participantsList.replaceChildren();

    if (activityCard.participants.length === 0) {
      const emptyMessage = document.createElement("li");
      emptyMessage.className = "empty-participants";
      emptyMessage.textContent = "No participants yet";
      activityCard.participantsList.appendChild(emptyMessage);
      return;
    }

    activityCard.participants.forEach((participant) => {
      const participantItem = document.createElement("li");
      const participantName = document.createElement("span");
      participantName.className = "participant-name";
      participantName.textContent = participant;
      participantItem.appendChild(participantName);

      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "remove-participant";
      removeButton.setAttribute(
        "aria-label",
        `Unregister ${participant} from ${activityName}`
      );
      removeButton.title = "Unregister participant";
      removeButton.innerHTML = `
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 5v5m4-5v5" />
        </svg>
      `;
      removeButton.addEventListener("click", async () => {
        removeButton.disabled = true;
        try {
          const response = await fetch(
            `/activities/${encodeURIComponent(activityName)}/participants?email=${encodeURIComponent(participant)}`,
            { method: "DELETE" }
          );
          const result = await response.json();
          if (!response.ok) {
            throw new Error(result.detail || "Failed to unregister participant.");
          }

          const participantIndex = activityCard.participants.indexOf(participant);
          if (participantIndex !== -1) {
            activityCard.participants.splice(participantIndex, 1);
          }
          updateActivityCard(activityName, activityCard);
        } catch (error) {
          messageDiv.textContent =
            error instanceof Error ? error.message : "Failed to unregister participant.";
          messageDiv.className = "error";
          messageDiv.classList.remove("hidden");
          console.error("Error unregistering participant:", error);
          updateActivityCard(activityName, activityCard);
          setTimeout(() => {
            messageDiv.classList.add("hidden");
          }, 5000);
        }
      });
      participantItem.appendChild(removeButton);
      activityCard.participantsList.appendChild(participantItem);
    });
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
        `;

        const availability = document.createElement("p");
        availability.className = "availability";
        const availabilityLabel = document.createElement("strong");
        availabilityLabel.textContent = "Availability: ";
        const availabilityCount = document.createTextNode(`${spotsLeft} spots left`);
        availability.append(availabilityLabel, availabilityCount);
        activityCard.appendChild(availability);

        const participantsSection = document.createElement("div");
        participantsSection.className = "participants-section";

        const participantsHeading = document.createElement("h5");
        participantsHeading.textContent = `Participants (${details.participants.length})`;
        participantsSection.appendChild(participantsHeading);

        const participantsList = document.createElement("ul");
        participantsList.className = "participant-list";

        participantsSection.appendChild(participantsList);
        activityCard.appendChild(participantsSection);
        const cardState = {
          participants: details.participants,
          participantsHeading,
          participantsList,
          availabilityCount,
          maxParticipants: details.max_participants,
        };
        activityCards.set(name, cardState);
        updateActivityCard(name, cardState);

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        const activityCard = activityCards.get(activity);
        if (activityCard) {
          activityCard.participants.push(email);
          updateActivityCard(activity, activityCard);
        }
        signupForm.reset();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
