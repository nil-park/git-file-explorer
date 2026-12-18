FG_BOLD := \033[1m
FG_BLACK := \033[30m
FG_WHITE := \033[97m
BG_GREEN := \033[42m
BG_YELLOW := \033[43m
BG_BLUE := \033[44m
RESET := \033[0m

.PHONY: format test package

format:
	@printf "\n$(BG_BLUE)$(FG_WHITE)$(FG_BOLD) prettier $(RESET)\n"
	@npm run format
	@printf "\n$(BG_YELLOW)$(FG_BLACK)$(FG_BOLD) eslint --fix $(RESET)\n"
	@npm run lint:fix
	@printf "\n$(BG_YELLOW)$(FG_BLACK)$(FG_BOLD) anti-claudeism $(RESET)\n"
	@python3 scripts/anti-claudeism/anti_claudeism.py -r . --project-dict scripts/anti-claudeism/project-dictionary.json --check-unused-quotes

test:
	@printf "\n$(BG_BLUE)$(FG_WHITE)$(FG_BOLD) prettier --check $(RESET)\n"
	@npm run format:check
	@printf "\n$(BG_YELLOW)$(FG_BLACK)$(FG_BOLD) eslint $(RESET)\n"
	@npm run lint
	@printf "\n$(BG_GREEN)$(FG_WHITE)$(FG_BOLD) build and test $(RESET)\n"
	@npm test

package:
	@printf "\n$(BG_GREEN)$(FG_WHITE)$(FG_BOLD) vsce package $(RESET)\n"
	@npm run package
