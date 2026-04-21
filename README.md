## Soma Capital Technical Assessment

This is a technical assessment as part of the interview process for Soma Capital.

> [!IMPORTANT]  
> You will need a Pexels API key to complete the technical assessment portion of the application. You can sign up for a free API key at https://www.pexels.com/api/  

To begin, clone this repository to your local machine.

## Development

This is a [NextJS](https://nextjs.org) app, with a SQLite based backend, intended to be run with the LTS version of Node.

To run the development server:

```bash
npm i
npm run dev
```

## Task:

Modify the code to add support for due dates, image previews, and task dependencies.

### Part 1: Due Dates 

When a new task is created, users should be able to set a due date.

When showing the task list is shown, it must display the due date, and if the date is past the current time, the due date should be in red.

### Part 2: Image Generation 

When a todo is created, search for and display a relevant image to visualize the task to be done. 

To do this, make a request to the [Pexels API](https://www.pexels.com/api/) using the task description as a search query. Display the returned image to the user within the appropriate todo item. While the image is being loaded, indicate a loading state.

You will need to sign up for a free Pexels API key to make the fetch request. 

### Part 3: Task Dependencies

Implement a task dependency system that allows tasks to depend on other tasks. The system must:

1. Allow tasks to have multiple dependencies
2. Prevent circular dependencies
3. Show the critical path
4. Calculate the earliest possible start date for each task based on its dependencies
5. Visualize the dependency graph

## Solution

[Walkthrough recording (Loom)](https://www.loom.com/share/858141abfb8849e1983ddadbc7fa3f27)

I knew the task would be iterative because there were three parts, each building on the last. Therefore the foundation needed to make every later step easier. The existing types were loose enough that adding a field required manually finding every call site that referenced it. Before any feature work, I put three things in place:

- Tied the API and client to Prisma's generated types as the single source of truth
- Added a `JsonShape<T>` helper for the JSON wire format (Date becomes string)
- Banned raw `fetch` outside `lib/api.ts` at the lint level

From then on, `tsc` and the linter found all the update locations for me. Because the stylebook lives in the repo next to the code, there is no drift between what a doc says and what is actually enforced. A new teammate, human or AI, can be onboarded without a handoff meeting.

The same approach shaped how I added schema fields. When `notBeforeDate` went in, I made it required first, with no migration, just a `prisma generate`. The compiler then listed the four call sites I needed to update. Once I had updated each one, I changed the field to optional.

The other half of the workflow was the AI. Each time a preference came up, we captured it as a persistent rule the AI would carry into the next session:

- Keep edits minimal
- Coerce once at the fetch boundary
- Push back when you disagree

The compiler and linter narrow what the AI has to check. The rules record preferences the AI would otherwise have to relearn. Each feature took less effort than the one before.

## Submission:

1. Add a new "Solution" section to this README with a description and screenshot or recording of your solution. 
2. Push your changes to a public GitHub repository.
3. Submit a link to your repository in the application form.

Thanks for your time and effort. We'll be in touch soon!
