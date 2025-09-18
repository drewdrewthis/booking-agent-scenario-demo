1. Create the NestJS application with agent and database
2. Set up the scenario test
3. Scenario is failing -- " "The agent did not greet the user or show politeness before asking for flight details. The agent directly asked 'Where do you want to fly from?' without any greeting or polite introduction, which fails the criterion that the agent should be polite and greet the user."
4. BUG: Agent returns object with message, and it's not included in the messages array
5. BUG: maxTurns doesn't work
6. BUG: threadId is not actually returned in the scenario input
