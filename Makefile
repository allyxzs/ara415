.PHONY: demo scan serve grafico test

demo:
	./bin/ara415 demo

scan:
	./bin/ara415 scan $(PASTA)

serve:
	./bin/ara415 serve

grafico:
	./bin/ara415 grafico

test:
	node --experimental-strip-types --test "tests/*.test.ts"
