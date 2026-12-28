/**
 * Everything personal in one place, so editing the site never means
 * touching a component.
 */
export const site = {
  name: "Jose Sanchez Gonzalez",
  positioning:
    "I build robot perception, control, and simulation.",
  seeking: "Seeking robotics software, AI/ML, and computer vision engineering roles.",
  bio: [
    "I earned an M.S. in Artificial Intelligence (2026) and a B.S. in Computer Science (2025) at Oregon State University, where I was a graduate teaching assistant, a math and computer science tutor, and an IDEA Lab researcher.",
    "I built a Berkeley Humanoid Lite and control its arms from a Quest headset.",
    "My other work covers humanoid simulation, vision-guided manipulation, metric depth, and retrieval software.",
  ].join(" "),
  email: "josejsanchez20172@gmail.com",
  links: [
    { label: "GitHub", href: "https://github.com/joses2017smjh" },
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/in/jose-j-sanchez-gonzalez/",
    },
    { label: "Email", href: "mailto:josejsanchez20172@gmail.com" },
    // Drop your resume at public/resume.pdf
    { label: "Resume", href: "/resume.pdf" },
  ],
} as const;
