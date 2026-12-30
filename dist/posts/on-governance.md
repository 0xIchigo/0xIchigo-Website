# On Governance

By [Evan Wyatt](https://www.0xichigo.xyz/about.md) · 2026-08-28 · [Web page](https://www.0xichigo.xyz/posts/on-governance/)

![](https://www.0xichigo.xyz/media/on-governance.jpg)

the voting period for SGP-0001, SGP-0002, and SGP-0003 ended today as epoch 1023 came to a close. both SGP-0001 and SGP-0002 passed.

SGP-0003 ended with 142.84M SOL voting for, 50.15M SOL voting against, and 72.03M SOL abstaining.

solana's governance is designed such that there is no onchain mechanism that explicitly states "this proposal has passed" or "this proposal has failed."

all it does is record votes.

whether SGP-0003 passes depends on which document you read. excluding votes to abstain, it finishes at 74.0%, which is comfortably past the two-thirds line. count them, and the proposal fails at 53.9%, or nowhere near close.

this is not a math problem. rather, this is a question legal systems have been answering for centuries: when two texts disagree, which one is law?

## what the rules actually say

![SGP voting policy requiring two-thirds of decisive votes and excluding abstentions.](https://www.0xichigo.xyz/media/voting-rules.png)

the SGP repository's [`README.md`](https://github.com/solana-foundation/solana-governance-proposals/tree/init-sgp-readme) (i.e., the document these proposals were filed under), at the time that SGP-0003 was filed, was explicit:

> **For ≥ two-thirds (66.67%) of For + Against stake**. Abstain is not counted.

this is spelt out in prose: "the threshold is measured over decisive votes only."

[solana's governance portal](https://governance.solana.com/proposals) and [FAQ](https://governance.solana.com/faq) describe this differently: one-third of network stake must participate, and the percentages displayed on the proposal are computed over *all* votes cast, abstentions included. under this framing, SGP-0003's 53.9% reads as a failure.

interestingly, the proposal itself—frozen at a commit SHA, the exact text stake was committed against—contains [voting rules](https://github.com/solana-foundation/solana-governance-proposals/pull/5/changes#diff-483bf7cb247f13de44f822559bd1d16cc32fe89b0abaf6d2eafbfef5268eedfeR128) that state abstentions don't count toward the threshold.

if we score each proposal under each reading:

| | excluding abstain (README + SGP text) | including abstain (portal display) |
| --- | --- | --- |
| SGP-0001 | 97.7% ✅ | 86.0% ✅ |
| SGP-0002 | 72.7% ✅ | 67.0% ✅ |
| SGP-0003 | 74.0% ✅ | 53.9% ❌ |

SGP-0001 and SGP-0002 pass under every interpretation. however, SGP-0003 doesn't.

## how you resolve conflicting texts

courts resolve this kind of conflict with interpretive canons, with three of them pointing in the same direction here:
- the rules in effect at filing govern
- specific beats general
- binding text beats explanatory guidance

### the rules in effect at filing govern

SGP-0003 was proposed, supported, snapshotted, and voted before the constitution was ratified. SGP-0001 was on the same ballot.

a legal framework can't reach backward and change the pass condition of a vote already underway. this is non-retroactivity, and it's about as close to a universal legal principle as you can get.

the american supreme court calls it a presumption "deeply rooted in our jurisprudence" (*Landgraf v. USI Film Products*, 1994), and in election law, specifically, courts refuse to change the rules of an election on the eve of a vote for exactly this reason (*Purcell v. Gonzalez*, 2006).

you don't change the rules of an election during an election.

### specific beats general

![Proposal text specifying how to calculate a supermajority over three epochs.](https://www.0xichigo.xyz/media/specific.png)

*lex specialis derogat legi generali*

when a specific provision and a general one conflict, the specific one controls (see *RadLAX Gateway Hotel v. Amalgamated Bank*, 2012). the voting rules written inside SGP-0003 itself, frozen at the commit SHA validators committed stake against, are the most specific text in the system.

and, they say that abstentions don't count.

### binding text beats explanatory guidance

![SGP documentation distinguishing the on-chain tally from the policy defined in the README.](https://www.0xichigo.xyz/media/policy.png)

the SGP repo's README [defines itself as policy](https://github.com/solana-foundation/solana-governance-proposals#how-an-sgp-works):

> The on-chain program records the tally; this README defines the **policy** — what is votable, the thresholds, and what an outcome means.

a FAQ is an explainer. in administrative law, agency guidance doesn't override the regulation it summarizes. guidance documents and opinion letters "lack the force of law" according to *Christensen v. Harris County* (2000), and the deference courts once gave such guidance has been eroding for years (see *Kisor*, 2019 or *Loper Bright*, 2024).

when the pamphlet and the statute disagree, the statute wins.

under the rules SGP-0003 was filed under, it passed.

there's also a deeper argument here that goes beyond which document controls, courtesy of my brilliant colleague and SGP-0002 co-author matt (everyone go follow [@\_\_lostin\_\_](https://x.com/__lostin__)): why does the threshold exist at all?

governance votes exist to prevent the network from forking. that's it, wrap it up, folks—that's the whole point.

the *real* vote has always been the software validators *choose* to run and the feature gates that get activated. an SGP is simply a way of measuring in advance whether a change has enough support that nobody credibly forks over it. that's why the threshold is a two-thirds supermajority and not a 50%+1: it mirrors the consensus math. you want the same kind of margin securing the decision that secures the chain.

if we read this against that purpose, counting abstentions makes absolutely no sense. an abstention is not a signal that a validator will refuse to update their software—it isn't a fork threat. it's "so guys I may have some reservations about this but I'll thug it out and accept the outcome, whatever it may be." this is precisely the stake *you don't need to count when you're measuring fork risk*. the votes that matter to the question the threshold exists to answer are for and against because those are the only two that express an intent to run, or refuse, the software.

so the text says abstentions don't count, and the purpose of the rule says the same thing. in legal interpretation, when the text and purpose agree, the argument is over.

the interesting question is why we're able to have this argument at all.

## everyone has fought about abstentions

if it feels like an embarrassing crypto-native failure, well, I'm happy to say that it isn't. the semantics around abstentions have tripped up some of the most "sophisticated" institutions.

for example, article 27(3) of the UN charter says that substantive resolutions require "the concurring votes of the permanent members." if we are to take this literally, a P5 abstention is a veto since you can't concur by staying silent.

however, starting in 1946, the council simply proceeded as if abstentions didn't block, and every permanent member acquiesced. by 1971, in the namibia advisory opinion, the ICJ blessed the practice as settled law. that is, decades of consistent usage had quietly amended the text.

the EU saw the same problem and solved it another way. under article 238(4) TFEU, abstentions by members present do not prevent the adoption of acts requiring unanimity. one institution settled it by practice; the other encoded it. keep that contrast in mind—we'll revisit that later.

the lesson for us here is that where there is no court, interpretation disputes get settled by practice and acquiescence, which means the *first* precedent carries enormous weight. whatever the network accepts for SGP-0003 becomes the rule.

looking at delaware corporate law, the default standard for shareholder votes (i.e., DGCL §216 holds "a majority of shares present and entitled to vote") is that abstention functionally counts as no. under a "majority of votes cast" standard, it doesn't. identical tallies can produce opposite outcomes depending on which phrase a company's charter uses. even the corpos in their patagonia vests still mess this up, which is why modern governing documents specify them explicitly rather than leave them up to inference.

we can also look to italy's referendum quorum. italian abrogative referendums require 50% turnout to be valid. that single design choice turns abstention into a weapon. opponents of a referendum campaign for people to stay home because non-votes kill quorum while a no vote helps meet it. in 1991, bettino craxi famously told italians to skip the referendum and go to the beach. it backfired spectacularly as turnout cleared 62% and the referendum passed anyway, but this was revisited in 2016. that is, the "trivelle" offshore drilling referendum died at ~31% turnout, and it was killed by this same strategy.

abstention semantics define the strategic game.

![A message asking whether abstentions count toward the supermajority denominator.](https://www.0xichigo.xyz/media/abstain.png)

under the README's rules, abstaining is expressive; it signals reservation without affecting the outcome. under a quorum-plus-inclusive rule, abstaining is a kill vote. these are different games with different optimal strategies, and a voter who doesn't know which game they're playing cannot vote strategically at all. this kind of ambiguity distorts the vote itself.

## what if the constitution had failed?

my DMs this week have had a recurring question, other than abstention semantics: what would happen to SGP-0002 and SGP-0003 if SGP-0001 had failed? would the other two votes have meant anything?

the answer is yes.

SGP-0002 and SGP-0003 don't derive their validity from the constitution. they were filed and supported prior to the constitution. technically, since the constitution was on the same ballot, SGP-0002 and SGP-0003 should be voted under the preceding process, which includes the README.

a constitution failing to ratify does not vaporize the procedure that precedes it. instead, it just leaves the procedure in place. the two economic proposals would stand as mandates of the interim process, exactly as binding as that process ever was (social layer goes brrrrr).

there's a good historical precedent for governance systems bootstrapping themselves this way. since everyone on solana loves to overindex on america (myself included because I cited american case law earlier in this article lol), let's look at the american constitution. the articles of confederation required unanimous consent of all thirteen states for any amendment. the constitution ignored that, declaring itself effective upon ratification by nine. the founding document of american law violated the law it replaced. and, it didn't matter—legitimacy came from acceptance, rather than procedural continuity.

legal theorists call the thing at the bottom of every legal system the *grundnorm*, the foundational rule that can't itself be legally justified, only accepted. this has been litigated everywhere across time and place, and courts split on it. for example, pakistan's supreme court accepted the argument (*The State v. Dosso*, 1958) while it was rejected for rhodesia's white-minority UDI (*Madzimbamuto v. Lardner-Burke*, privy council, 1969).

this points at the honest answer that underlies the entire question: these are signaling votes. SGPs are votes on whether we, the solana community, should pressure the core devs into implementing something we voted on. these votes are exactly as binding as the social consensus behind them, before the constitution and after. all SGP-0001 sought was to formalize consensus.

## immutable texts with mutable meanings

I'm ngl this is the bit that I find funny.

solana's governance process is rather obsessive about textual integrity. proposals are frozen at a specific commit SHA. the onchain proposal account links to that exact commit. any amendments to an SGP require an entirely new SGP that supersedes the old one.

validators commit stake against an immutable document.

so, the decision rule (i.e., the thing that determines what all that immutable text actually *means*) lives off-chain, unpinned, in two documents that disagree with each other.

svmgov simply records tallies. it records how much stake voted for, how much stake voted against, and how much stake abstained. svmgov never computes whether a proposal passed or failed. there is no instruction on any onchain mechanism that evaluates whether a proposal passed.

the pass/fail judgement happens with all of us at the social layer.

## now what?

the good news is that this is a small, rather boring, solved problem.

encode the decision rule in the proposal account at creation: quorum, threshold, and abstention semantics, frozen alongside the commit SHA. when voting ends, acceptance is *computed* instead of argued over.

now that SGP-0001 has passed, the [README has been updated](https://github.com/solana-foundation/solana-governance-proposals/pull/8) to reflect the "***new***" (lmao) rules.

nonetheless, we are building at the frontiers of a new layer for social coordination. we can look to our friends from other ecosystems that are further along than we are, and draw learnings from them.

for example, cosmos governance encodes quorum, threshold, and veto parameters in protocol, with the threshold measured over non-abstaining stake. the astute reader will realize that this is essentially the README's abstention semantics enforced by code. tezos has baked amendment thresholds into its protocol since 2018. for both of these ecosystems, the question of whether a vote passed is a query instead of a debate.

solana's first governance cycle under this new system stress-tested the counting machinery, and it held with over 60% of stake participating, hundreds of validators voting, [hundreds of staker overrides](https://perp.so/governance) (SGP-0001 had 751 overrides, SGP-0002 had 901, and SGP-0003 had 739).

what this cycle exposed was that the interpretation layer is the one piece still running off of vibes. this is a clear gap, and closing it going forward is of paramount importance if we actually want to take this governance stuff seriously.

the text was immutable. next time, the meaning should be too.



(I have jester's privilege)

*disclosure: I co-authored SGP-0002, and helius voted in this cycle. SGP-0002 passed under every interpretation of the rules discussed here—nothing in this piece relitigates my own proposal’s outcome. shoutout mert mumtaz for the insane motion.*

[Read the original on X ↗](https://x.com/0xIchigo/status/2093407084142289225)
