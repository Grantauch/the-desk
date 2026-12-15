# The Death Harvest: local archival photograph

Issue #422 / Team Desk #515. The existing opening 1905 Yale–Harvard photograph now loads from GrantDesk, removing a third-party image-host dependency. The caption retains its Commons archive citation and adds a complete-photograph link that works without JavaScript. The existing truthful title-card fallback is retained when the local image fails or scripts are disabled. Narrative, other artwork, interactions and shared save runtime are unchanged.

The Commons file record identifies Pictorial News Co., 1905, Library of Congress digital ID pan.6a29130, and U.S. public-domain status due to expired copyright:
https://commons.wikimedia.org/wiki/File:Bulldogs_vs._Crimson_football_game_1905.JPG

The unchanged JPEG is 2288 by 656 pixels and 228673 bytes. No crop, filter, upscaling or generated artwork was introduced. SHA-1 matches the Commons record: 003c9da35404fd4215cf8bd39c337d612bac5a77.

SHA-256: 1e3387ac23b2eeca344b6ea68cf3ad7b0d5b83f69bc29b01f85df7e842085d48.

The archive regression suite covers successful decoding, blocked external image hosts, failed local media and JavaScript-disabled reading. Protected CI and post-merge hosted acceptance remain separate gates. Physical classroom acceptance is separate. Release evidence belongs in the PR and #422 receipt.
