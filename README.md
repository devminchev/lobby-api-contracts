# Lobby Contracts
👉 http://static0.psnative.pgt.gaia/personalised_lobby/
or
👉 https://lobby-contracts-excite-native-applications-afbb9aa7a85de3847c2f.gitpages.enjoy-platform.net/

(if you can't access it, it's permissions)

## Additional notes on certain endpoints

### Section Games API

`/content/sections/{sectionId}/sitegames?member={memberid}`

- If `memberid` is present a call to ML index is made to get data for `SuggestedForYou` games section.

### Games Search API

`/content/sites/{siteName}/platform/{platform}/sitegames?search=term&page=1`

- Payload should return combined data from both siteGame and Game model.

### Game Config & Game Info APIs

- The gameId will be available in the siteGame payload as `gameId` property.

`/content/game-config/{gameId}`

`/content/games/{gameId}`

- Should include gameSkin/mobileGameSkin in the payload
