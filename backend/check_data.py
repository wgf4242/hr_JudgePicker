import asyncio
from tortoise import Tortoise
from models import Rule

async def main():
    await Tortoise.init(
        db_url='sqlite://database.db',
        modules={'models': ['models']}
    )
    
    rules = await Rule.all()
    print('Rules data:')
    for rule in rules:
        print(f'Rule {rule.id}: level_ratios={rule.level_ratios}')
        print(f'Rule {rule.id}: major_ratios={rule.major_ratios}')
        print('---')
    
    await Tortoise.close_connections()

if __name__ == '__main__':
    asyncio.run(main())